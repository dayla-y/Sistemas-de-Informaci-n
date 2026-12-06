import { childRequiredSupplies } from '../utils/supplies.js';
import { AgeCategoryModel } from '../models/ageCategory.js';
import { monthsAndOverflow } from '../utils/age.js';
import { ChildModel } from '../models/child.js';
import { CheckinModel } from '../models/checkin.js';
import { validateAgeForReception } from '../utils/age.js';
import { CheckoutModel } from '../models/checkout.js';

const hoyMexico = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
// POST /api/children/:childId/checkins
// Body:
// {
//   dropped_off_by, dropped_off_relationship, dropped_off_id_number?,
//   has_visible_injuries: bool,
//   injuries_notes?: string,
//   injuries?: [{ body_zone, injury_type, severity, description?, photo_url? }]
//   supplies?: [{ supply_type_id, quantity_delivered }]
// }
export const createCheckin = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    // 1) Estado del menor: sólo activos (no de baja)
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja; no puede recibirse' });
    }

    // 2) Validación de edad exacta
    const ageCheck = validateAgeForReception(child.birth_date, new Date());
    if (!ageCheck.ok) {
      return res.status(409).json({ message: `Recepción rechazada: ${ageCheck.reason}` });
    }

    // 3) Datos mínimos de quién entrega
    const { dropped_off_by, dropped_off_relationship, dropped_off_id_number } = req.body;
    if (!dropped_off_by || !dropped_off_relationship) {
      return res.status(400).json({ message: 'Nombre y parentesco de quien entrega son obligatorios' });
    }

    // 4) Validación de insumos (movido aquí dentro)
    const requiredSupplies = await childRequiredSupplies(req.params.childId);
    const deliveredByType = new Map(
      (req.body.supplies || []).map(s => [Number(s.supply_type_id), Number(s.quantity_delivered) || 0])
    );

    const missing = [];
    for (const reqSup of requiredSupplies) {
      const delivered = deliveredByType.get(Number(reqSup.supply_type_id)) || 0;
      if (delivered < reqSup.quantity_required) {
        missing.push(`${reqSup.name} (${delivered}/${reqSup.quantity_required})`);
      }
    }

    if (missing.length > 0) {
      return res.status(409).json({
        message: `No se puede recibir al menor, faltan insumos: ${missing.join(', ')}`,
        missingSupplies: missing,
      });
    }

    // 5) Inspección física
    const hasInjuries = !!req.body.has_visible_injuries;
    const injuries = Array.isArray(req.body.injuries) ? req.body.injuries : [];

    // 6) Crear el checkin
    const { id: checkinId } = await CheckinModel.create({
      child_id: req.params.childId,
      checked_in_by: req.user.id,
      dropped_off_by,
      dropped_off_relationship,
      dropped_off_id_number,
      age_months_at_checkin: ageCheck.months,
      has_visible_injuries: hasInjuries,
      injuries_notes: req.body.injuries_notes || null,
    });

    for (const inj of injuries) {
      if (!inj.body_zone || !inj.injury_type) continue;
      await CheckinModel.addInjury(checkinId, {
        body_zone: inj.body_zone,
        injury_type: inj.injury_type,
        severity: inj.severity || 'leve',
        description: inj.description || null,
        photo_url: inj.photo_url || null, // simulado
      });
    }

    // 7) Categoría por edad (para derivar cunero, pañal, etc.)
    const { months } = monthsAndOverflow(child.birth_date);
    const ageCategory = await AgeCategoryModel.forMonths(months);

    // Guarda el snapshot de insumos entregados
    for (const s of req.body.supplies || []) {
      await CheckinModel.addSupply(checkinId, {
        supply_type_id: s.supply_type_id,
        quantity_delivered: s.quantity_delivered,
        is_sufficient: true,
      });
    }

    const created = (await CheckinModel.listByChild(req.params.childId))
      .find(c => c.id === checkinId);

    return res.status(201).json({ message: 'Recepción registrada', checkin: created });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const listCheckins = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const checkins = await CheckinModel.listByChild(req.params.childId);
    res.json({ checkins });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const checkout = async (req, res) => {
  try {
    const { picked_up_by, picked_up_by_id_number, notes } = req.body;
    if (!picked_up_by) {
      return res.status(400).json({ message: 'Nombre de quien recoge es obligatorio' });
    }

    // Verificación rápida: ¿está dentro?
    const inside = await CheckoutModel.isInside(req.params.childId);
    if (!inside) {
      return res.status(409).json({
        message: 'El menor no está dentro de la guardería (ya salió o no ha entrado)',
      });
    }

    const result = await authorizeCheckoutAndGeneratePdf({
      childId: req.params.childId,
      pickedUpBy: picked_up_by,
      pickedUpByIdNumber: picked_up_by_id_number || null,
      checkedOutByUserId: req.user.id,
      notes: notes || null,
    });

    return res.json({
      message: 'Salida autorizada y resumen diario generado',
      checkout: {
        checkinId: result.checkinId,
        date: result.date,
        pdfUrl: result.pdfUrl,
      },
    });
  } catch (e) {
    console.error(e);
    if (e.status) return res.status(e.status).json({ message: e.message, ...e });
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/status
export const getChildStatus = async (req, res) => {
  try {
    const inside = await CheckoutModel.isInside(req.params.childId);
    const today = hoyMexico;
    const pdf = await CheckoutModel.findPdf(req.params.childId, today);

    return res.json({
      isInside: !!inside,
      checkinId: inside?.id || null,
      checkedInAt: inside?.checked_in_at || null,
      todayPdf: pdf ? {
        date: pdf.summary_date,
        generatedAt: pdf.generated_at,
        url: `/api/children/${req.params.childId}/daily-summary.pdf?date=${pdf.summary_date}`,
      } : null,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};


export const listDailyPdfs = async (req, res) => {
  try {
    const { from, to, childId } = req.query;
    const pdfs = await CheckoutModel.listPdfs({ from, to, childId });
    return res.json({ pdfs });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error al listar reportes' });
  }
};