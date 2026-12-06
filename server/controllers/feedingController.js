import { pool } from '../config/db.js';
import { FeedingModel } from '../models/feeding.js';
import { ChildModel } from '../models/child.js';
import { ClassroomModel } from '../models/classroom.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';
import { SchoolCycleModel } from '../models/schoolCycle.js';
import { monthsAndOverflow } from '../utils/age.js';

// GET /api/feeding/schedules?ageCategoryId=
export const listSchedules = async (req, res) => {
  try {
    const { ageCategoryId } = req.query;
    const schedules = await FeedingModel.listSchedules({
      ageCategoryId: ageCategoryId ? Number(ageCategoryId) : undefined,
    });
    return res.json({ schedules });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/feeding/schedules
export const listChildSchedules = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const { months } = monthsAndOverflow(child.birth_date);
    const schedules = await FeedingModel.schedulesForMonths(months);
    return res.json({ months, schedules });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/children/:childId/feeding/records
export const registerMeal = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      meal_schedule_id, meal_date,
      ate = true, ate_full = true, asked_extra = false,
      extra_served = false, extra_quantity = null,
      diet_restriction_id = null, notes = null,
    } = req.body;

    if (!meal_schedule_id || !meal_date) {
      return res.status(400).json({
        message: 'Horario de comida y fecha son obligatorios',
      });
    }

    const cycle = await SchoolCycleModel.findActive();
    if (!cycle) return res.status(409).json({ message: 'No hay ciclo activo' });

    const current = await ClassroomStudentModel.activeForChild(child.id);

    // Si se marca que pidió extra, debe venir cuánto y si se sirvió
    if (asked_extra && !extra_served) {
    }

    const record = await FeedingModel.upsertRecord({
      child_id: child.id,
      classroom_id: current?.classroom_id || null,
      cycle_id: cycle.id,
      meal_schedule_id,
      meal_date,
      ate, ate_full, asked_extra, extra_served, extra_quantity,
      diet_restriction_id, notes,
      registered_by: req.user.id,
    });

    return res.status(201).json({ message: 'Registro de comida guardado', record });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/classrooms/:id/feeding?date=YYYY-MM-DD
export const listClassroomMeals = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'La fecha es obligatoria' });

    const records = await FeedingModel.listRecordsByClassroomDate(req.params.id, date);
    return res.json({ records });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/feeding/records?from=&to=
export const listChildMeals = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const { from, to } = req.query;
    const records = await FeedingModel.listRecordsByChild(child.id, { from, to });
    return res.json({ records });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// === Restricciones alimenticias ===

// GET /api/children/:childId/feeding/restrictions
export const listRestrictions = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const restrictions = await FeedingModel.listRestrictions(child.id);
    return res.json({ restrictions });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/children/:childId/feeding/restrictions
// Regla del transcript: SOLO con receta médica vigente + periodo.
export const createRestriction = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const {
      restriction_type, description, substitute,
      prescription_ref, prescription_date, valid_from, valid_to,
    } = req.body;

    if (!restriction_type || !description) {
      return res.status(400).json({
        message: 'Tipo y descripción de la restricción son obligatorios',
      });
    }
    if (!prescription_ref || !prescription_date || !valid_from || !valid_to) {
      return res.status(400).json({
        message: 'La restricción requiere receta médica con folio, fecha y periodo de vigencia',
      });
    }
    if (new Date(valid_to) < new Date(valid_from)) {
      return res.status(400).json({ message: 'La vigencia "hasta" no puede ser anterior a "desde"' });
    }
    if (new Date(valid_to) < new Date()) {
      return res.status(409).json({ message: 'La receta ya está vencida' });
    }

    const { id } = await FeedingModel.createRestriction({
      child_id: child.id,
      restriction_type, description, substitute,
      prescription_ref, prescription_date, valid_from, valid_to,
      created_by: req.user.id,
    });

    return res.status(201).json({ message: 'Restricción alimenticia registrada', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// DELETE /api/children/:childId/feeding/restrictions/:id
export const deactivateRestriction = async (req, res) => {
  try {
    await FeedingModel.deactivateRestriction(req.params.id, req.params.childId);
    return res.json({ message: 'Restricción desactivada' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// === Inventario del salón ===

// GET /api/classrooms/:id/inventory
export const listInventory = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    const inventory = await FeedingModel.listInventory(req.params.id);
    return res.json({ inventory });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/classrooms/:id/inventory
// Body: { items: [{ supply_type_id, quantity, min_quantity }] }
export const setInventory = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });

    const items = Array.isArray(req.body.items) ? req.body.items : [];
    for (const it of items) {
      if (!it.supply_type_id) continue;
      await FeedingModel.upsertInventory({
        classroom_id: req.params.id,
        supply_type_id: it.supply_type_id,
        quantity: Number(it.quantity) || 0,
        min_quantity: Number(it.min_quantity) || 0,
        updated_by: req.user.id,
      });
    }
    const inventory = await FeedingModel.listInventory(req.params.id);
    const lowStock = await FeedingModel.alertLowStock(req.params.id);
    return res.json({ message: 'Inventario actualizado', inventory, lowStock });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/classrooms/:id/inventory/alerts
export const lowStockAlerts = async (req, res) => {
  try {
    const lowStock = await FeedingModel.alertLowStock(req.params.id);
    return res.json({ lowStock });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const getClassroomSchedules = async (req, res) => {
  try {
    // Obtenemos la categoría del salón
    const [classroom] = await pool.query(
      'SELECT age_category_id FROM classrooms WHERE id = ?',
      [req.params.id]
    );
    if (!classroom.length) return res.status(404).json({ message: 'Salón no encontrado' });

    // Buscamos los horarios que le corresponden a esa categoría
    const [schedules] = await pool.query(
      'SELECT * FROM meal_schedules WHERE age_category_id = ? AND is_active = 1 ORDER BY start_time',
      [classroom[0].age_category_id]
    );

    return res.json({ schedules });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error al obtener horarios' });
  }
};