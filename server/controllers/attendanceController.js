import { AttendanceModel } from '../models/attendance.js';
import { ChildModel } from '../models/child.js';
import { SchoolCycleModel } from '../models/schoolCycle.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';

const VALID_STATUS = [
  'presente', 'ausente_justificado', 'ausente_injustificado',
  'retardo', 'salida_tarde',
];

// POST /api/children/:childId/attendance
export const upsertAttendance = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      attendance_date, status = 'presente',
      notified_in_advance = false, notification_method = null,
      checkin_at = null, checkout_at = null, minutes_late = null,
      notes = null,
    } = req.body;

    if (!attendance_date) {
      return res.status(400).json({ message: 'La fecha es obligatoria' });
    }
    if (!VALID_STATUS.includes(status)) {
      return res.status(400).json({ message: 'Estado de asistencia inválido' });
    }

    const cycle = await SchoolCycleModel.findActive();
    if (!cycle) return res.status(409).json({ message: 'No hay ciclo activo' });

    // Salón actual (snapshot)
    const current = await ClassroomStudentModel.activeForChild(req.params.childId);

    // Regla del transcript: si falta/retraso sin aviso => marcar reporte a autoridad
    const isAbsenceWithoutNotice =
      (status === 'ausente_injustificado' || status === 'retardo' || status === 'salida_tarde') &&
      !notified_in_advance;

    const record = await AttendanceModel.upsert({
      child_id: req.params.childId,
      classroom_id: current?.classroom_id || null,
      cycle_id: cycle.id,
      attendance_date,
      status,
      notified_in_advance,
      notification_method,
      notified_at: notified_in_advance ? new Date() : null,
      checkin_at,
      checkout_at,
      minutes_late,
      notes,
      registered_by: req.user.id,
    });

    return res.status(201).json({
      message: 'Asistencia registrada',
      attendance: record,
      // Aviso al front: requiere reporte a autoridad (el admin lo confirma)
      requiresAuthorityReport: isAbsenceWithoutNotice,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/attendance
export const listChildAttendance = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const { from, to } = req.query;
    const records = await AttendanceModel.listByChild(req.params.childId, { from, to });
    return res.json({ attendance: records });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/classrooms/:id/attendance?date=YYYY-MM-DD
export const listClassroomAttendance = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'La fecha es obligatoria' });
    const records = await AttendanceModel.listByClassroomDate(req.params.id, date);
    return res.json({ attendance: records });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/attendance/:id/report-authority  (admin)
export const reportAttendanceToAuthority = async (req, res) => {
  try {
    const record = await AttendanceModel.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Registro no encontrado' });
    if (record.report_to_authority) {
      return res.status(409).json({ message: 'Ya fue reportado a la autoridad' });
    }
    await AttendanceModel.reportToAuthority(req.params.id, req.user.id);
    return res.json({ message: 'Reporte a autoridad registrado' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/attendance/unnotified?cycleId=1&date=YYYY-MM-DD  (admin/enfermeria)
export const listUnnotifiedAbsences = async (req, res) => {
  try {
    const { cycleId, date } = req.query;
    if (!cycleId || !date) {
      return res.status(400).json({ message: 'cycleId y date son obligatorios' });
    }
    const records = await AttendanceModel.listUnnotifiedAbsences({
      cycleId: Number(cycleId), date,
    });
    return res.json({ absences: records });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};