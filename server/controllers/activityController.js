import { ActivityModel } from '../models/activity.js';
import { ClassroomModel } from '../models/classroom.js';
import { SchoolCycleModel } from '../models/schoolCycle.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';
import { ChildModel } from '../models/child.js';
import { pool } from '../config/db.js';

const VALID_ACTIVITY_STATUS = ['programada', 'realizada', 'cancelada'];

// GET /api/activities/types
export const listActivityTypes = async (_req, res) => {
  try {
    const types = await ActivityModel.listTypes();
    return res.json({ activityTypes: types });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/classrooms/:id/activities   (cuidador encargado o admin)
export const createActivity = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    if (!classroom.is_active) return res.status(409).json({ message: 'El salón está inactivo' });

    const {
      activity_type_id, title, description,
      scheduled_date, start_time, end_time,
      requires_supplies = false, supplies_notes = null,
    } = req.body;

    if (!activity_type_id || !title || !scheduled_date) {
      return res.status(400).json({ message: 'Tipo, título y fecha son obligatorios' });
    }

    const cycle = await SchoolCycleModel.findActive();
    if (!cycle) return res.status(409).json({ message: 'No hay ciclo activo' });

    // 1. Buscar todos los salones del mismo nivel (categoría) en este ciclo
    const [siblingClassrooms] = await pool.query(
      `SELECT id FROM classrooms 
       WHERE age_category_id = ? AND cycle_id = ? AND is_active = 1`,
      [classroom.age_category_id, cycle.id]
    );

    // 2. Crear la actividad en cada salón del nivel
    const createdIds = [];
    for (const sibling of siblingClassrooms) {
      const { id } = await ActivityModel.create({
        classroom_id: sibling.id,
        cycle_id: cycle.id,
        activity_type_id,
        title: title.trim(),
        description,
        scheduled_date,
        start_time,
        end_time,
        requires_supplies,
        supplies_notes,
        created_by: req.user.id,
      });
      createdIds.push(id);
    }

    return res.status(201).json({ 
      message: `Actividad programada para ${siblingClassrooms.length} salón(es) del nivel`,
      createdIds 
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/classrooms/:id/activities?date=&status=
export const listClassroomActivities = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });

    const { date, status } = req.query;
    const activities = await ActivityModel.list({
      classroomId: classroom.id, date, status,
    });
    return res.json({ activities });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/activities?classroomId=&date=&status=
export const listActivities = async (req, res) => {
  try {
    const { classroomId, date, status } = req.query;
    const activities = await ActivityModel.list({
      classroomId: classroomId ? Number(classroomId) : undefined,
      date, status,
    });
    return res.json({ activities });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/activities/:id
export const getActivity = async (req, res) => {
  try {
    const activity = await ActivityModel.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Actividad no encontrada' });
    const participation = await ActivityModel.listParticipation(activity.id);
    return res.json({ activity, participation });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/activities/:id/status   (cuidador encargado o admin)
export const updateActivityStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['programada', 'realizada', 'cancelada'].includes(status)) {
      return res.status(400).json({ message: 'Estado inválido' });
    }
    const activity = await ActivityModel.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Actividad no encontrada' });
    await ActivityModel.updateStatus(activity.id, status);
    return res.json({ message: 'Estado actualizado' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/activities/:id/participation
// Body: { child_id, participated, notes }
// El cuidador registra si el niño participó (o no) en la actividad.
export const registerParticipation = async (req, res) => {
  try {
    const { child_id, participated = true, notes = null } = req.body;
    if (!child_id) return res.status(400).json({ message: 'El menor es obligatorio' });

    const activity = await ActivityModel.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Actividad no encontrada' });

    const child = await ChildModel.findById(child_id);
    if (!child) return res.status(404).json({ message: 'Menor no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    // Validar que el niño esté en el salón de la actividad
    const current = await ClassroomStudentModel.activeForChild(child.id);
    if (!current || current.classroom_id !== activity.classroom_id) {
      return res.status(409).json({
        message: 'El menor no está asignado al salón de esta actividad',
      });
    }

    await ActivityModel.upsertParticipation({
      activity_id: activity.id,
      child_id: child.id,
      participated: !!participated,
      notes,
      registered_by: req.user.id,
    });

    return res.status(201).json({ message: 'Participación registrada' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/activities/:id/participation
export const listActivityParticipation = async (req, res) => {
  try {
    const activity = await ActivityModel.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Actividad no encontrada' });
    const participation = await ActivityModel.listParticipation(activity.id);
    return res.json({ participation });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/activities
export const listChildActivities = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const participation = await ActivityModel.listChildParticipation(child.id);
    return res.json({ participation });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};