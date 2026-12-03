import { pool } from '../config/db.js';
import { parseScheduleTimes, datesBetween } from '../utils/medicationSchedule.js';

export const MedicationFollowupModel = {
  // === Medicamentos (consulta extendida) ===
  async listActiveByChild(childId) {
    const [rows] = await pool.query(
      `SELECT m.*
       FROM medications m
       WHERE m.child_id = ? AND m.is_active = 1
       ORDER BY m.start_date DESC`,
      [childId]
    );
    return rows;
  },

  async findMedication(id) {
    const [rows] = await pool.query('SELECT * FROM medications WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async generateDoses(medication) {
    const times = parseScheduleTimes(medication.schedule_times);
    if (times.length === 0) return { inserted: 0 };

    const start = medication.start_date;
    const end = medication.end_date || medication.start_date; 
    
    const dates = datesBetween(start, end);
    if (dates.length === 0) return { inserted: 0 };

    const values = [];
    for (const d of dates) {
      for (const t of times) {
        values.push([medication.id, medication.child_id, d, t]);
      }
    }
    if (values.length === 0) return { inserted: 0 };

    const [r] = await pool.query(
      `INSERT IGNORE INTO medication_doses
        (medication_id, child_id, dose_date, scheduled_time)
       VALUES ?`,
      [values]
    );
    return { inserted: r.affectedRows };
  },

  /** Dosis del día para un niño */
  async listDosesByChildDate(childId, date) {
    const [rows] = await pool.query(
      `SELECT md.*, m.name AS medication_name, m.dose, m.dose_quantity,
              m.dose_unit, m.administration_route, m.schedule_times
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       WHERE md.child_id = ? AND md.dose_date = ?
       ORDER BY md.scheduled_time`,
      [childId, date]
    );
    return rows;
  },

  /** Dosis del día para un salón (pase de medicamentos) */
  async listDosesByClassroomDate(classroomId, date) {
    const [rows] = await pool.query(
      `SELECT md.*, m.name AS medication_name, m.dose, m.dose_quantity,
              m.dose_unit, m.administration_route, m.schedule_times,
              ch.first_name, ch.last_name
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       JOIN children ch ON ch.id = md.child_id
       JOIN classroom_students cs
         ON cs.child_id = md.child_id AND cs.unassigned_at IS NULL
       WHERE cs.classroom_id = ? AND md.dose_date = ?
       ORDER BY md.scheduled_time, ch.last_name`,
      [classroomId, date]
    );
    return rows;
  },

  /** Historial de dosis de un medicamento */
  async listDosesByMedication(medicationId) {
    const [rows] = await pool.query(
      `SELECT * FROM medication_doses
       WHERE medication_id = ?
       ORDER BY dose_date DESC, scheduled_time`,
      [medicationId]
    );
    return rows;
  },

  async findDose(id) {
    const [rows] = await pool.query(
      `SELECT md.*, m.name AS medication_name, m.dose, m.dose_quantity,
              m.dose_unit, m.administration_route
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       WHERE md.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  /** Marcar dosis: administrada / omitida / rechazada */
  async updateDoseStatus(id, { status, administered_by, notes }) {
    const administeredAt = status === 'administrada' ? new Date() : null;
    await pool.query(
      `UPDATE medication_doses
       SET status = ?, administered_at = ?, administered_by = ?, notes = ?
       WHERE id = ?`,
      [status, administeredAt, administered_by || null, notes || null, id]
    );
  },

  // === Eventos adversos ===
  async addEvent({
    dose_id, child_id, event_type, severity, description,
    reported_to_nursing, created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO medication_events
        (dose_id, child_id, event_type, severity, description,
         reported_to_nursing, reported_at, reported_by, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [dose_id, child_id, event_type, severity, description || null,
       reported_to_nursing ? 1 : 0,
       reported_to_nursing ? new Date() : null,
       reported_to_nursing ? created_by : null,
       created_by]
    );
    return { id: r.insertId };
  },

  async listEventsByChild(childId) {
    const [rows] = await pool.query(
      `SELECT me.*, m.name AS medication_name, md.dose_date, md.scheduled_time
       FROM medication_events me
       JOIN medication_doses md ON md.id = me.dose_id
       JOIN medications m ON m.id = md.medication_id
       WHERE me.child_id = ?
       ORDER BY me.created_at DESC`,
      [childId]
    );
    return rows;
  },

  async findEvent(id) {
    const [rows] = await pool.query('SELECT * FROM medication_events WHERE id = ?', [id]);
    return rows[0] || null;
  },

  // === Reportes a enfermería ===
  async createNursingReport({
    child_id, classroom_id, source, medication_event_id,
    symptoms, severity, created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO nursing_reports
        (child_id, classroom_id, source, medication_event_id,
         symptoms, severity, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [child_id, classroom_id || null, source, medication_event_id || null,
       symptoms, severity, created_by]
    );
    return { id: r.insertId };
  },

  async listNursingReports({ status, childId } = {}) {
    const where = [];
    const params = [];
    if (status)  { where.push('nr.status = ?');   params.push(status); }
    if (childId) { where.push('nr.child_id = ?'); params.push(childId); }
    const [rows] = await pool.query(
      `SELECT nr.*, ch.first_name, ch.last_name, c.code AS classroom_code,
              u.name AS created_by_name
       FROM nursing_reports nr
       JOIN children ch ON ch.id = nr.child_id
       LEFT JOIN classrooms c ON c.id = nr.classroom_id
       JOIN users u ON u.id = nr.created_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY nr.created_at DESC`,
      params
    );
    return rows;
  },

  async findNursingReport(id) {
    const [rows] = await pool.query(
      `SELECT nr.*, ch.first_name, ch.last_name
       FROM nursing_reports nr
       JOIN children ch ON ch.id = nr.child_id
       WHERE nr.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async attendNursingReport(id, {
    attended_by, attention_notes, parents_notified, parents_pickup_required,
  }) {
    const status = parents_pickup_required ? 'derivado_a_padres' : 'atendido';
    await pool.query(
      `UPDATE nursing_reports
       SET status = ?, attended_by = ?, attended_at = NOW(),
           attention_notes = ?, parents_notified = ?,
           parents_notified_at = ?, parents_pickup_required = ?
       WHERE id = ?`,
      [status, attended_by, attention_notes || null,
       parents_notified ? 1 : 0,
       parents_notified ? new Date() : null,
       parents_pickup_required ? 1 : 0, id]
    );
  },
};