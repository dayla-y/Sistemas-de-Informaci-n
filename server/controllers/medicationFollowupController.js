import { MedicationFollowupModel } from '../models/medicationFollowup.js';
import { ChildModel } from '../models/child.js';
import { MedicalRecordModel } from '../models/medicalRecord.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';
import { ClassroomModel } from '../models/classroom.js';

// === Medicamentos ===

// GET /api/children/:childId/medications
export const listActiveMedications = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    const medications = await MedicationFollowupModel.listActiveByChild(child.id);
    return res.json({ medications });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/children/:childId/medications
// Regla: SOLO si hay receta vigente en el expediente médico.
// POST /api/children/:childId/medications
export const createMedication = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    // Verificar receta vigente
    const { record } = await MedicalRecordModel.getByChild(child.id);
    if (!record || !record.has_prescription) {
      return res.status(409).json({
        message: 'No se puede registrar un tratamiento sin receta médica en el expediente',
      });
    }
    
    if (!record.prescription_valid_until) {
       return res.status(409).json({
        message: 'La receta no tiene fecha de vigencia. Actualízala.',
      });
    }

    const validUntil = new Date(record.prescription_valid_until);
    const today = new Date();
    
    // Ajustamos las horas a 00:00:00 para comparar solo el día
    validUntil.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    // Si la fecha de vencimiento es estrictamente menor a hoy, entonces sí está vencida
    if (validUntil < today) {
      return res.status(409).json({
        message: `La receta médica venció el ${validUntil.toLocaleDateString()}. Actualízala antes de registrar el tratamiento.`,
      });
    }

    const {
      name, prescription_ref, dose, dose_quantity, dose_unit,
      administration_route, schedule, times_per_day, schedule_times,
      start_date, end_date, prescribed_by, notes,
    } = req.body;

    // Validaciones estrictas
    if (!name || !dose || !start_date) {
      return res.status(400).json({
        message: 'Nombre, dosis y fecha de inicio son obligatorios',
      });
    }
    if (!schedule_times) {
      return res.status(400).json({
        message: 'Debes indicar los horarios (schedule_times), ej. "08:00,14:00,20:00"',
      });
    }

    // Formatear fechas para evitar errores de MySQL si vienen vacías
    const finalStartDate = start_date ? start_date.split('T')[0] : null;
    const finalEndDate = end_date ? end_date.split('T')[0] : null;

    const { pool } = await import('../config/db.js');
    const [r] = await pool.query(
      `INSERT INTO medications
        (child_id, name, prescription_ref, dose, dose_quantity, dose_unit,
         administration_route, schedule, times_per_day, schedule_times,
         start_date, end_date, prescribed_by, notes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [child.id, name, prescription_ref || record.prescription_ref || null,
       dose, dose_quantity || null, dose_unit || null,
       administration_route || 'oral', schedule || null,
       times_per_day || null, schedule_times,
       finalStartDate, finalEndDate, prescribed_by || null, notes || null]
    );

    const medication = await MedicationFollowupModel.findMedication(r.insertId);
    
    // Generar dosis programadas
    const gen = await MedicationFollowupModel.generateDoses(medication);

    return res.status(201).json({
      message: 'Medicamento registrado y dosis programadas',
      medication,
      dosesGenerated: gen.inserted,
    });
  } catch (e) {
    console.error('ERROR INSERTANDO MEDICAMENTO:', e); // <-- IMPORTANTE: Ver la consola de Node
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};
// GET /api/medications/:id/doses
export const listDosesByMedication = async (req, res) => {
  try {
    const doses = await MedicationFollowupModel.listDosesByMedication(req.params.id);
    return res.json({ doses });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// === Dosis del día ===

// GET /api/children/:childId/medications/doses?date=YYYY-MM-DD
export const listChildDoses = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'La fecha es obligatoria' });
    const doses = await MedicationFollowupModel.listDosesByChildDate(
      req.params.childId, date
    );
    return res.json({ doses });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/classrooms/:id/medications?date=YYYY-MM-DD
export const listClassroomDoses = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'La fecha es obligatoria' });
    const doses = await MedicationFollowupModel.listDosesByClassroomDate(
      req.params.id, date
    );
    return res.json({ doses });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/medication-doses/:id
// Body: { status, notes }
export const updateDose = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const valid = ['administrada', 'omitida', 'rechazada', 'pendiente'];
    if (!valid.includes(status)) {
      return res.status(400).json({ message: 'Estado de dosis inválido' });
    }
    const dose = await MedicationFollowupModel.findDose(req.params.id);
    if (!dose) return res.status(404).json({ message: 'Dosis no encontrada' });

    await MedicationFollowupModel.updateDoseStatus(dose.id, {
      status,
      administered_by: req.user.id,
      notes,
    });

    return res.json({ message: 'Dosis actualizada' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// === Eventos adversos ===

// POST /api/medication-doses/:id/events
export const addDoseEvent = async (req, res) => {
  try {
    const dose = await MedicationFollowupModel.findDose(req.params.id);
    if (!dose) return res.status(404).json({ message: 'Dosis no encontrada' });

    const { event_type, severity = 'leve', description = null,
            reported_to_nursing = false } = req.body;

    const valid = ['vomito','rechazo','reaccion_adversa','somnolencia','fiebre','otro'];
    if (!valid.includes(event_type)) {
      return res.status(400).json({ message: 'Tipo de evento inválido' });
    }

    const { id } = await MedicationFollowupModel.addEvent({
      dose_id: dose.id,
      child_id: dose.child_id,
      event_type, severity, description,
      reported_to_nursing,
      created_by: req.user.id,
    });

    // Si se reporta a enfermería, crear el nursing_report ligado
    let nursingReportId = null;
    if (reported_to_nursing) {
      const current = await ClassroomStudentModel.activeForChild(dose.child_id);
      const nr = await MedicationFollowupModel.createNursingReport({
        child_id: dose.child_id,
        classroom_id: current?.classroom_id || null,
        source: 'medicamento',
        medication_event_id: id,
        symptoms: `Evento adverso (${event_type}): ${description || 'sin descripción'}`,
        severity,
        created_by: req.user.id,
      });
      nursingReportId = nr.id;
    }

    return res.status(201).json({
      message: 'Evento registrado',
      eventId: id,
      nursingReportId,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/medications/events
export const listChildEvents = async (req, res) => {
  try {
    const events = await MedicationFollowupModel.listEventsByChild(req.params.childId);
    return res.json({ events });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// === Reportes a enfermería ===

// POST /api/children/:childId/nursing-reports
// Body: { symptoms, severity, source? }
export const createNursingReport = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const { symptoms, severity = 'leve', source = 'cuidador' } = req.body;
    if (!symptoms || !symptoms.trim()) {
      return res.status(400).json({ message: 'Describe los síntomas' });
    }

    const current = await ClassroomStudentModel.activeForChild(child.id);

    const { id } = await MedicationFollowupModel.createNursingReport({
      child_id: child.id,
      classroom_id: current?.classroom_id || null,
      source, symptoms: symptoms.trim(), severity,
      created_by: req.user.id,
    });

    return res.status(201).json({ message: 'Reporte enviado a enfermería', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/nursing-reports?status=&childId=
export const listNursingReports = async (req, res) => {
  try {
    const { status, childId } = req.query;
    const reports = await MedicationFollowupModel.listNursingReports({ status, childId });
    return res.json({ reports });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/nursing-reports/:id/attend
export const attendNursingReport = async (req, res) => {
  try {
    const report = await MedicationFollowupModel.findNursingReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Reporte no encontrado' });
    if (report.status !== 'pendiente') {
      return res.status(409).json({ message: 'El reporte ya fue atendido' });
    }

    const {
      attention_notes = null,
      parents_notified = false,
      parents_pickup_required = false,
    } = req.body;

    await MedicationFollowupModel.attendNursingReport(report.id, {
      attended_by: req.user.id,
      attention_notes,
      parents_notified,
      parents_pickup_required,
    });

    return res.json({ message: 'Reporte atendido' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};