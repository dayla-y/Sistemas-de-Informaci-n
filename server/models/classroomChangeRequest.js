import { pool } from '../config/db.js';

export const ClassroomChangeRequestModel = {
  async create({ child_id, from_classroom_id, to_classroom_id, requested_by, reason }) {
    const [r] = await pool.query(
      `INSERT INTO classroom_change_requests
        (child_id, from_classroom_id, to_classroom_id, requested_by, reason)
       VALUES (?, ?, ?, ?, ?)`,
      [child_id, from_classroom_id || null, to_classroom_id, requested_by, reason]
    );
    return { id: r.insertId };
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT r.*, ch.first_name, ch.last_name, ch.birth_date,
              cf.code AS from_code, cf.name AS from_name,
              ct.code AS to_code, ct.name AS to_name,
              ur.name AS requester_name, uv.name AS reviewer_name
       FROM classroom_change_requests r
       JOIN children ch ON ch.id = r.child_id
       LEFT JOIN classrooms cf ON cf.id = r.from_classroom_id
       JOIN classrooms ct ON ct.id = r.to_classroom_id
       JOIN users ur ON ur.id = r.requested_by
       LEFT JOIN users uv ON uv.id = r.reviewed_by
       WHERE r.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async list({ status, childId } = {}) {
    const where = [];
    const params = [];
    if (status)  { where.push('r.status = ?');   params.push(status); }
    if (childId) { where.push('r.child_id = ?'); params.push(childId); }

    const [rows] = await pool.query(
      `SELECT r.*, ch.first_name, ch.last_name,
              cf.code AS from_code, cf.name AS from_name,
              ct.code AS to_code, ct.name AS to_name,
              ur.name AS requester_name
       FROM classroom_change_requests r
       JOIN children ch ON ch.id = r.child_id
       LEFT JOIN classrooms cf ON cf.id = r.from_classroom_id
       JOIN classrooms ct ON ct.id = r.to_classroom_id
       JOIN users ur ON ur.id = r.requested_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY r.created_at DESC`,
      params
    );
    return rows;
  },

  async hasPendingForChild(childId) {
    const [rows] = await pool.query(
      `SELECT id FROM classroom_change_requests
       WHERE child_id = ? AND status = 'pendiente' LIMIT 1`,
      [childId]
    );
    return rows[0] || null;
  },

  async approve(id, reviewerId) {
    await pool.query(
      `UPDATE classroom_change_requests
       SET status = 'aprobada', reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ? AND status = 'pendiente'`,
      [reviewerId, id]
    );
  },

    async reject(id, reviewerId, reason) {
    await pool.query(
      `UPDATE classroom_change_requests
       SET status = 'rechazada', reviewed_by = ?, reviewed_at = NOW(),
           rejection_reason = ?
       WHERE id = ? AND status = 'pendiente'`,
      [reviewerId, reason, id]
    );
  },
};