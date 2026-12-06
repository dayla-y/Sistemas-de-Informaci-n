import { NursingInterventionModel } from '../models/nursingIntervention.js';
import { IncidentModel } from '../models/incident.js';
import { NursingReportModel } from '../models/nursingReport.js';
import { AnthropometricRecordModel } from '../models/anthropometricRecord.js';
import { ChildModel } from '../models/child.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';

// ============================================================
// INTERVENCIONES SIN RECETA
// ============================================================

/*
TODO:
Terminar de seguir el patrón en todo:
  await logAction({
    userId: req.user.id,
    actionType: 'crear', //depende del tipo, crear, eliminar, cambiar, ey
    entityType: 'incidente', //lo que se hizo
    entityId: id,
    description: `Registró un incidente (${incident_type}) para ${child.first_name} ${child.last_name}`
  });
 */

// POST /api/children/:childId/nursing/interventions
export const createIntervention = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      intervention_date, intervention_time,
      category, description, product_name, dose,
      parents_notified = false, notes = null,
    } = req.body;

    if (!intervention_date || !intervention_time || !category || !description) {
      return res.status(400).json({
        message: 'Fecha, hora, categoría y descripción son obligatorios',
      });
    }

    const current = await ClassroomStudentModel.activeForChild(child.id);

    const { id } = await NursingInterventionModel.create({
      child_id: child.id,
      classroom_id: current?.classroom_id || null,
      intervention_date, intervention_time,
      category, description, product_name, dose,
      administered_by: req.user.id,
      parents_notified, notes,
    });

    return res.status(201).json({ message: 'Intervención registrada', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/nursing/interventions
export const listInterventions = async (req, res) => {
  try {
    const { from, to } = req.query;
    const rows = await NursingInterventionModel.listByChild(req.params.childId, { from, to });
    return res.json({ interventions: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/nursing/interventions?date=YYYY-MM-DD
export const listInterventionsByDate = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'La fecha es obligatoria' });
    const rows = await NursingInterventionModel.listByDate(date);
    return res.json({ interventions: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// ============================================================
// INCIDENTES
// ============================================================

// POST /api/children/:childId/incidents
export const createIncident = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      incident_date, incident_time, incident_type, severity = 'leve',
      body_zone = null, description, witnesses = null,
      first_aid_given = false, first_aid_notes = null,
      requires_canalization = false, photo_url = null,
    } = req.body;

    if (!incident_date || !incident_time || !incident_type || !description) {
      return res.status(400).json({
        message: 'Fecha, hora, tipo y descripción son obligatorios',
      });
    }

    const current = await ClassroomStudentModel.activeForChild(child.id);

    const { id } = await IncidentModel.create({
      child_id: child.id,
      classroom_id: current?.classroom_id || null,
      incident_date, incident_time, incident_type, severity,
      body_zone, description,
      reported_by: req.user.id,
      witnesses, first_aid_given, first_aid_notes,
      requires_canalization, photo_url,
    });
      await logAction({
      userId: req.user.id,
      actionType: 'crear',
      entityType: 'incidente',
      entityId: id,
      description: `Registró un incidente (${incident_type}) para ${child.first_name} ${child.last_name}`
    });

    return res.status(201).json({ message: 'Incidente registrado', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }

};

// GET /api/children/:childId/incidents
export const listIncidents = async (req, res) => {
  try {
    const { status, severity, from, to } = req.query;
    const rows = await IncidentModel.list({
      childId: req.params.childId, status, severity, from, to,
    });
    return res.json({ incidents: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/incidents?status=&severity=&from=&to=
export const listAllIncidents = async (req, res) => {
  try {
    const { status, severity, from, to } = req.query;
    const rows = await IncidentModel.list({ status, severity, from, to });
    return res.json({ incidents: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/incidents/:id
export const getIncident = async (req, res) => {
  try {
    const incident = await IncidentModel.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incidente no encontrado' });
    return res.json({ incident });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// POST /api/incidents/:id/close
export const closeIncident = async (req, res) => {
  try {
    const incident = await IncidentModel.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incidente no encontrado' });
    if (incident.status === 'cerrado') {
      return res.status(409).json({ message: 'El incidente ya está cerrado' });
    }
    const { closure_notes = null } = req.body;
    await IncidentModel.close(incident.id, {
      closed_by: req.user.id, closure_notes,
    });
    return res.json({ message: 'Incidente cerrado' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// ============================================================
// SÍNTOMAS / CANALIZACIONES (nursing_reports extendido)
// ============================================================

// POST /api/children/:childId/nursing/reports
export const createNursingReport = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      symptoms, severity = 'leve', source = 'cuidador',
      incident_id = null, medication_event_id = null,
    } = req.body;

    if (!symptoms || !symptoms.trim()) {
      return res.status(400).json({ message: 'Describe los síntomas' });
    }

    const current = await ClassroomStudentModel.activeForChild(child.id);

    const { id } = await NursingReportModel.create({
      child_id: child.id,
      classroom_id: current?.classroom_id || null,
      source, incident_id, medication_event_id,
      symptoms: symptoms.trim(), severity,
      created_by: req.user.id,
    });

    // Si viene de un incidente, lo ligamos y pasamos a 'canalizado'
    if (incident_id) {
      await IncidentModel.linkNursingReport(incident_id, id);
    }

    return res.status(201).json({ message: 'Reporte enviado a enfermería', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/nursing/reports?status=&childId=&from=&to=
export const listNursingReports = async (req, res) => {
  try {
    const { status, childId, from, to } = req.query;
    const rows = await NursingReportModel.list({ status, childId, from, to });
    return res.json({ reports: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/nursing/reports/:id/attend
export const attendNursingReport = async (req, res) => {
  try {
    const report = await NursingReportModel.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Reporte no encontrado' });
    if (report.status !== 'pendiente') {
      return res.status(409).json({ message: 'El reporte ya fue atendido' });
    }

    const {
      attention_notes = null,
      parents_notified = false,
      parents_pickup_required = false,
      canalization_type = null,
      canalization_notes = null,
    } = req.body;

    if (canalization_type && !['llamada_padres','salida_anticipada','traslado_medico','ambulancia'].includes(canalization_type)) {
      return res.status(400).json({ message: 'Tipo de canalización inválido' });
    }

    await NursingReportModel.attend(report.id, {
      attended_by: req.user.id,
      attention_notes,
      parents_notified,
      parents_pickup_required,
      canalization_type,
      canalization_notes,
    });

    return res.json({ message: 'Reporte atendido' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// ============================================================
// PESO Y TALLA (una vez al mes)
// ============================================================

// POST /api/children/:childId/anthropometrics
// Regla: no se puede registrar dos veces el mismo mes para el mismo niño.
// Si ya existe, devuelve 409 con el registro existente (para que el front
// ofrezca "corregir" si el usuario es admin/enfermería).
export const createAnthropometric = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const {
      record_date, weight_kg, height_cm,
      weight_percentile = null, height_percentile = null,
      bmi = null, notes = null,
    } = req.body;

    if (!record_date || weight_kg == null || height_cm == null) {
      return res.status(400).json({
        message: 'Fecha, peso y talla son obligatorios',
      });
    }
    if (Number(weight_kg) <= 0 || Number(height_cm) <= 0) {
      return res.status(400).json({ message: 'Peso y talla deben ser mayores a 0' });
    }

    const d = new Date(record_date);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;

    const existing = await AnthropometricRecordModel.findForMonth(child.id, year, month);
    if (existing) {
      return res.status(409).json({
        message: `Ya existe un registro de peso/talla para ${month}/${year}. Solo se permite uno por mes.`,
        existing,
      });
    }

    const { id } = await AnthropometricRecordModel.create({
      child_id: child.id,
      record_date, record_year: year, record_month: month,
      weight_kg: Number(weight_kg), height_cm: Number(height_cm),
      weight_percentile, height_percentile, bmi,
      measured_by: req.user.id, notes,
    });

    return res.status(201).json({ message: 'Peso y talla registrados', id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// PUT /api/anthropometrics/:id
// Solo admin/enfermería. Sirve para "corregir" el registro del mes
// (no crea uno nuevo; mantiene la regla de uno por mes).
export const updateAnthropometric = async (req, res) => {
  try {
    const { weight_kg, height_cm, weight_percentile, height_percentile, bmi, notes } = req.body;
    const updated = await AnthropometricRecordModel.update(req.params.id, {
      weight_kg, height_cm, weight_percentile, height_percentile, bmi, notes,
    });
    if (!updated) return res.status(400).json({ message: 'Nada para actualizar' });
    return res.json({ message: 'Registro actualizado' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/anthropometrics
export const listAnthropometrics = async (req, res) => {
  try {
    const { from, to } = req.query;
    const rows = await AnthropometricRecordModel.listByChild(req.params.childId, { from, to });
    return res.json({ records: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/children/:childId/anthropometrics/last
export const getLastAnthropometric = async (req, res) => {
  try {
    const last = await AnthropometricRecordModel.lastForChild(req.params.childId);
    return res.json({ record: last });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/anthropometrics?year=&month=
export const listAnthropometricsByMonth = async (req, res) => {
  try {
    const now = new Date();
    const year = Number(req.query.year) || now.getUTCFullYear();
    const month = Number(req.query.month) || (now.getUTCMonth() + 1);
    const rows = await AnthropometricRecordModel.listByMonth(year, month);
    return res.json({ records: rows, year, month });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};