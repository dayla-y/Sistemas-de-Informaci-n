import { pool } from '../config/db.js';

export const NursingReportModel = {
  async create({
    child_id, classroom_id, source = 'cuidador',
    incident_id = null, medication_event_id = null,
    symptoms, severity = 'leve', created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO nursing_reports
        (child_id, classroom_id, source, incident_id, medication_event_id,
         symptoms, severity, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, classroom_id || null, source,
       incident_id || null, medication_event_id || null,
       symptoms, severity, created_by]
    );
    return { id: r.insertId };
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT nr.*, ch.first_name, ch.last_name,
              u.name AS created_by_name
       FROM nursing_reports nr
       JOIN children ch ON ch.id = nr.child_id
       JOIN users u ON u.id = nr.created_by
       WHERE nr.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async list({ status, childId, from, to } = {}) {
    const where = [];
    const params = [];
    if (status)  { where.push('nr.status = ?');        params.push(status); }
    if (childId) { where.push('nr.child_id = ?');      params.push(childId); }
    if (from)    { where.push('DATE(nr.created_at) >= ?'); params.push(from); }
    if (to)      { where.push('DATE(nr.created_at) <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT nr.*, ch.first_name, ch.last_name, u.name AS created_by_name
       FROM nursing_reports nr
       JOIN children ch ON ch.id = nr.child_id
       JOIN users u ON u.id = nr.created_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY nr.created_at DESC`,
      params
    );
    return rows;
  },

  async attend(id, {
    attended_by, attention_notes,
    parents_notified, parents_pickup_required,
    canalization_type = null, canalization_notes = null,
  }) {
    const status =
      canalization_type ? 'derivado_a_padres'
      : parents_pickup_required ? 'derivado_a_padres'
      : 'atendido';
    await pool.query(
      `UPDATE nursing_reports
       SET status = ?, attended_by = ?, attended_at = NOW(),
           attention_notes = ?, parents_notified = ?,
           parents_notified_at = ?, parents_pickup_required = ?,
           canalization_type = ?, canalization_notes = ?,
           canalized_at = ?
       WHERE id = ?`,
      [status, attended_by, attention_notes || null,
       parents_notified ? 1 : 0,
       parents_notified ? new Date() : null,
       parents_pickup_required ? 1 : 0,
       canalization_type || null, canalization_notes || null,
       canalization_type ? new Date() : null,
       id]
    );
  },
};