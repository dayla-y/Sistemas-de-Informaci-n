import { pool } from '../config/db.js';

export const JustificationModel = {
  /** Cuenta justificantes aprobados de un niño en un ciclo */
  async countApproved(childId, cycleId) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS total FROM justifications
       WHERE child_id = ? AND cycle_id = ? AND status = 'aprobada'`,
      [childId, cycleId]
    );
    return Number(rows[0].total || 0);
  },

  /** Límite permitido en el ciclo (default 3) */
  async maxAllowed(cycleId) {
    const [rows] = await pool.query(
      'SELECT max_justifications_per_year FROM school_cycles WHERE id = ?',
      [cycleId]
    );
    return rows.length ? Number(rows[0].max_justifications_per_year) : 3;
  },

  async create({
    child_id, cycle_id, attendance_id, justification_date,
    reason, method, document_url, valid_from, valid_to, created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO justifications
        (child_id, cycle_id, attendance_id, justification_date, reason,
         method, document_url, valid_from, valid_to, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, cycle_id, attendance_id || null, justification_date,
       reason, method, document_url || null, valid_from || null,
       valid_to || null, created_by]
    );
    return { id: r.insertId };
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT j.*, ch.first_name, ch.last_name
       FROM justifications j
       JOIN children ch ON ch.id = j.child_id
       WHERE j.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async list({ childId, cycleId, status } = {}) {
    const where = [];
    const params = [];
    if (childId) { where.push('j.child_id = ?'); params.push(childId); }
    if (cycleId) { where.push('j.cycle_id = ?'); params.push(cycleId); }
    if (status)  { where.push('j.status = ?');   params.push(status); }
    const [rows] = await pool.query(
      `SELECT j.*, ch.first_name, ch.last_name
       FROM justifications j
       JOIN children ch ON ch.id = j.child_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY j.justification_date DESC`,
      params
    );
    return rows;
  },

  async approve(id, reviewerId) {
    await pool.query(
      `UPDATE justifications
       SET status = 'aprobada', reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ? AND status = 'pendiente'`,
      [reviewerId, id]
    );
  },

  async reject(id, reviewerId, reason) {
    await pool.query(
      `UPDATE justifications
       SET status = 'rechazada', reviewed_by = ?, reviewed_at = NOW(),
           rejection_reason = ?
       WHERE id = ? AND status = 'pendiente'`,
      [reviewerId, id, reason]
    );
  },
};