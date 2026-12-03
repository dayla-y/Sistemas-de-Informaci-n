import { pool } from '../config/db.js';

export const PreinscriptionModel = {
  async create(data) {
    const [r] = await pool.query(
      `INSERT INTO preinscriptions
        (first_name, last_name, birth_date, gender, guardian_name, guardian_phone, guardian_email, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.first_name, data.last_name, data.birth_date, data.gender,
       data.guardian_name, data.guardian_phone,
       data.guardian_email || null, data.notes || null]
    );
    return { id: r.insertId, status: 'pendiente' };
  },

  async list(status) {
    let sql = 'SELECT * FROM preinscriptions';
    const params = [];
    if (status) { sql += ' WHERE status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM preinscriptions WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async approve(id, reviewerId) {
    await pool.query(
      `UPDATE preinscriptions SET status='aprobada', reviewed_by=?, reviewed_at=NOW()
       WHERE id=? AND status='pendiente'`,
      [reviewerId, id]
    );
  },

  async reject(id, reviewerId, reason) {
    await pool.query(
      `UPDATE preinscriptions SET status='rechazada', reviewed_by=?, reviewed_at=NOW(),
       rejection_reason=? WHERE id=? AND status='pendiente'`,
      [reviewerId, id, reason]
    );
  }
};