import { PickupModel } from '../models/pickup.js';
import { ChildModel } from '../models/child.js';
import { CheckoutModel } from '../models/checkout.js';
import { authorizeCheckoutAndGeneratePdf } from '../services/checkoutService.js';

// ============================================================
// VALIDACIÓN (endpoint para que el front/ESP32 pregunte ANTES)
// ============================================================

// POST /api/children/:childId/pickup/validate
// Body: { person_name?, person_id_number?, token?, method? }
export const validatePickup = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const { person_name, person_id_number, token } = req.body;
    if (!person_name && !person_id_number && !token) {
      return res.status(400).json({
        message: 'Envía nombre, identificación o token',
      });
    }

    const result = await PickupModel.validatePickup({
      childId: child.id,
      personName: person_name,
      personIdNumber: person_id_number,
      token,
    });

    return res.json({
      allowed: result.allowed,
      reason: result.reason,
      result: result.result,
      authorizedPerson: result.authorizedPerson
        ? {
            id: result.authorizedPerson.id,
            full_name: result.authorizedPerson.full_name,
            relationship: result.authorizedPerson.relationship,
          }
        : null,
      restrainingOrder: result.restrainingOrder
        ? {
            id: result.restrainingOrder.id,
            order_number: result.restrainingOrder.order_number,
            restricted_person_name: result.restrainingOrder.restricted_person_name,
          }
        : null,
      isInside: !!result.checkin,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// ============================================================
// CHECKOUT (autoriza + genera PDF)
// ============================================================

// POST /api/children/:childId/checkouts/authorize
// Body:
//   manual:  { method:'manual', person_name, person_id_number?, notes? }
//   ESP32:   { method:'nfc', ok:true, token:'UID123', notes? }
//   híbrido: { method:'nfc', ok:true, token:'UID123', person_name:'Ana' }
export const authorizeCheckout = async (req, res) => {
  try {
    const {
      method = 'manual',
      person_name,
      person_id_number,
      token,
      ok,
      notes,
    } = req.body;

    // Validaciones mínimas por modo
    if (method === 'manual' && !person_name) {
      return res.status(400).json({ message: 'Falta el nombre de quien recoge' });
    }
    if (['nfc','huella','qr'].includes(method) && !token && ok !== true) {
      return res.status(400).json({
        message: 'Para este método envía token o ok=true',
      });
    }

    const result = await authorizeCheckoutAndGeneratePdf({
      childId: req.params.childId,
      method,
      personName: person_name,
      personIdNumber: person_id_number,
      token,
      ok,
      checkedOutByUserId: req.user.id,
      notes,
    });

    return res.json({
      message: 'Salida autorizada y resumen diario generado',
      checkout: {
        checkinId: result.checkinId,
        date: result.date,
        pdfUrl: result.pdfUrl,
        authorizedPerson: result.authorizedPerson
          ? {
              id: result.authorizedPerson.id,
              full_name: result.authorizedPerson.full_name,
              relationship: result.authorizedPerson.relationship,
            }
          : null,
      },
    });
  } catch (e) {
    console.error(e);
    if (e.status) {
      return res.status(e.status).json({ message: e.message, result: e.result });
    }
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// ============================================================
// RESTRICCIONES DE ACERCAMIENTO
// ============================================================

// GET /api/children/:childId/restraining-orders
export const listRestrainingOrders = async (req, res) => {
  try {
    const rows = await PickupModel.listRestrainingOrders(req.params.childId);
    return res.json({ restrainingOrders: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/children/:childId/restraining-orders
export const createRestrainingOrder = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const {
      restricted_person_name, restricted_person_id, relationship,
      order_number, order_issued_by, order_date,
      valid_from, valid_to = null, notes = null,
    } = req.body;

    if (!restricted_person_name || !order_number || !order_issued_by ||
        !order_date || !valid_from) {
      return res.status(400).json({
        message: 'Nombre restringido, folio, autoridad, fecha de orden y vigencia desde son obligatorios',
      });
    }
    if (valid_to && new Date(valid_to) < new Date(valid_from)) {
      return res.status(400).json({ message: 'La vigencia hasta no puede ser anterior a desde' });
    }

    const { id } = await PickupModel.createRestrainingOrder({
      child_id: child.id,
      restricted_person_name, restricted_person_id, relationship,
      order_number, order_issued_by, order_date,
      valid_from, valid_to, notes,
      created_by: req.user.id,
    });

    return res.status(201).json({ message: 'Restricción de acercamiento registrada', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// DELETE /api/children/:childId/restraining-orders/:id
export const deactivateRestrainingOrder = async (req, res) => {
  try {
    await PickupModel.deactivateRestrainingOrder(req.params.id, req.params.childId);
    return res.json({ message: 'Restricción desactivada' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// ============================================================
// LOG DE INTENTOS
// ============================================================

// GET /api/children/:childId/pickup/attempts
export const listPickupAttempts = async (req, res) => {
  try {
    const { from, to } = req.query;
    const attempts = await PickupModel.listAttempts(req.params.childId, { from, to });
    return res.json({ attempts });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const listDailyPdfs = async (req, res) => {
  try {
    const { from, to, childId } = req.query;
    console.log("Buscando PDFs con:", from, to);
    const pdfs = await CheckoutModel.listPdfs({ from, to, childId });
    return res.json({ pdfs });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error al listar reportes' });
  }
};