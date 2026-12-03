import { pool } from '../config/db.js';

export const IncidentModel = {
  async create({
    child_id, classroom_id, incident_date, incident_time,
    incident_type, severity, body_zone, description,
    reported_by, witnesses, first_aid_given, first_aid_notes,
    requires_canalization, photo_url,
  }) {
    const [r] = await pool.query(
      `INSERT INTO incidents
        (child_id, classroom_id, incident_date, incident_time,
         incident_type, severity, body_zone, description,
         reported_by, witnesses, first_aid_given, first_aid_notes,
         requires_canalization, photo_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, classroom_id || null, incident_date, incident_time,
       incident_type, severity, body_zone || null, description,
       reported_by, witnesses || null,
       first_aid_given ? 1 : 0, first_aid_notes || null,
       requires_canalization ? 1 : 0, photo_url || null]
    );
    return { id: r.insertId };
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT i.*, ch.first_name, ch.last_name,
              u.name AS reported_by_name,
              ni.description AS intervention_description,
              nr.symptoms AS nursing_report_symptoms
       FROM incidents i
       JOIN children ch ON ch.id = i.child_id
       JOIN users u ON u.id = i.reported_by
       LEFT JOIN nursing_interventions ni ON ni.id = i.nursing_intervention_id
       LEFT JOIN nursing_reports nr ON nr.id = i.nursing_report_id
       WHERE i.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async list({ childId, status, severity, from, to } = {}) {
    const where = [];
    const params = [];
    if (childId)  { where.push('i.child_id = ?');      params.push(childId); }
    if (status)   { where.push('i.status = ?');        params.push(status); }
    if (severity) { where.push('i.severity = ?');      params.push(severity); }
    if (from)     { where.push('i.incident_date >= ?'); params.push(from); }
    if (to)       { where.push('i.incident_date <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT i.*, ch.first_name, ch.last_name,
              u.name AS reported_by_name
       FROM incidents i
       JOIN children ch ON ch.id = i.child_id
       JOIN users u ON u.id = i.reported_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY i.incident_date DESC, i.incident_time DESC`,
      params
    );
    return rows;
  },

  async linkIntervention(incidentId, interventionId) {
    await pool.query(
      'UPDATE incidents SET nursing_intervention_id = ? WHERE id = ?',
      [interventionId, incidentId]
    );
  },

  async linkNursingReport(incidentId, nursingReportId) {
    await pool.query(
      'UPDATE incidents SET nursing_report_id = ?, status = ? WHERE id = ?',
      [nursingReportId, 'canalizado', incidentId]
    );
  },

  async markAttended(incidentId) {
    await pool.query(
      "UPDATE incidents SET status = 'atendido' WHERE id = ? AND status = 'abierto'",
      [incidentId]
    );
  },

  async close(incidentId, { closed_by, closure_notes }) {
    await pool.query(
      `UPDATE incidents
       SET status = 'cerrado', closed_at = NOW(), closed_by = ?, closure_notes = ?
       WHERE id = ?`,
      [closed_by, closure_notes || null, incidentId]
    );
  },
};