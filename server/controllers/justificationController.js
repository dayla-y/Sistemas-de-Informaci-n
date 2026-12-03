import { JustificationModel } from '../models/justification.js';
import { AttendanceModel } from '../models/attendance.js';
import { ChildModel } from '../models/child.js';
import { SchoolCycleModel } from '../models/schoolCycle.js';

const VALID_METHODS = ['medica', 'familiar', 'institucional'];

// POST /api/children/:childId/justifications
export const createJustification = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      justification_date, reason, method,
      attendance_id = null, document_url = null,
      valid_from = null, valid_to = null,
    } = req.body;

    if (!justification_date || !reason || !method) {
      return res.status(400).json({
        message: 'Fecha, motivo y método son obligatorios',
      });
    }
    if (!VALID_METHODS.includes(method)) {
      return res.status(400).json({ message: 'Método de justificación inválido' });
    }

    const cycle = await SchoolCycleModel.findActive();
    if (!cycle) return res.status(409).json({ message: 'No hay ciclo activo' });

    // Regla: máximo N justificantes aprobados por ciclo (default 3)
    const maxAllowed = await JustificationModel.maxAllowed(cycle.id);
    const approved = await JustificationModel.countApproved(child.id, cycle.id);
    if (approved >= maxAllowed) {
      return res.status(409).json({
        message: `El menor ya alcanzó el máximo de ${maxAllowed} justificantes aprobados en este ciclo`,
      });
    }

    // Si viene attendance_id, validar que sea del mismo niño
    if (attendance_id) {
      const att = await AttendanceModel.findById(attendance_id);
      if (!att || att.child_id !== child.id) {
        return res.status(400).json({ message: 'Registro de asistencia inválido' });
      }
    }

    const { id } = await JustificationModel.create({
      child_id: child.id,
      cycle_id: cycle.id,
      attendance_id,
      justification_date,
      reason: reason.trim(),
      method,
      document_url,
      valid_from,
      valid_to,
      created_by: req.user.id,
    });

    return res.status(201).json({ message: 'Justificante enviado', justificationId: id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/justifications
export const listChildJustifications = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const { status } = req.query;
    const items = await JustificationModel.list({ childId: child.id, status });
    return res.json({ justifications: items });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/justifications?status=&cycleId=
export const listJustifications = async (req, res) => {
  try {
    const { status, cycleId } = req.query;
    const items = await JustificationModel.list({
      status,
      cycleId: cycleId ? Number(cycleId) : undefined,
    });
    return res.json({ justifications: items });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/justifications/:id/approve  (admin)
export const approveJustification = async (req, res) => {
  try {
    const j = await JustificationModel.findById(req.params.id);
    if (!j) return res.status(404).json({ message: 'Justificante no encontrado' });
    if (j.status !== 'pendiente') {
      return res.status(409).json({ message: 'El justificante ya fue revisado' });
    }

    // Revalidamos límite al aprobar
    const maxAllowed = await JustificationModel.maxAllowed(j.cycle_id);
    const approved = await JustificationModel.countApproved(j.child_id, j.cycle_id);
    if (approved >= maxAllowed) {
      return res.status(409).json({
        message: `Ya se alcanzó el máximo de ${maxAllowed} justificantes aprobados`,
      });
    }

    await JustificationModel.approve(j.id, req.user.id);

    // Si está ligado a una asistencia, marcarla como justificada
    if (j.attendance_id) {
      await AttendanceModel.upsert({
        ...(await AttendanceModel.findById(j.attendance_id)),
        status: 'ausente_justificado',
        registered_by: req.user.id,
      });
    }

    return res.json({ message: 'Justificante aprobado' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/justifications/:id/reject  (admin)
export const rejectJustification = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'El motivo de rechazo es obligatorio' });
    }
    const j = await JustificationModel.findById(req.params.id);
    if (!j) return res.status(404).json({ message: 'Justificante no encontrado' });
    if (j.status !== 'pendiente') {
      return res.status(409).json({ message: 'El justificante ya fue revisado' });
    }
    await JustificationModel.reject(j.id, req.user.id, reason.trim());
    return res.json({ message: 'Justificante rechazado' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/justifications/remaining
export const remainingJustifications = async (req, res) => {
  try {
    const cycle = await SchoolCycleModel.findActive();
    if (!cycle) return res.status(409).json({ message: 'No hay ciclo activo' });
    const maxAllowed = await JustificationModel.maxAllowed(cycle.id);
    const approved = await JustificationModel.countApproved(
      req.params.childId, cycle.id
    );
    return res.json({
      cycleId: cycle.id,
      maxAllowed,
      approved,
      remaining: Math.max(0, maxAllowed - approved),
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};