
import { pool } from '../config/db.js';

export const PreinscriptionModel = {
  
async create(data) {
  const isPrenatal = Number(data.is_born) === 0;

  const [r] = await pool.query(
    `INSERT INTO preinscriptions (
      first_name,
      last_name,
      birth_date,
      expected_birth_date,
      gender,
      is_born,
      guardian_name,
      guardian_phone,
      guardian_email,
      notes,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.first_name || null,
      data.last_name || null,
      data.birth_date || null,
      data.expected_birth_date || null,
      data.gender || null,
      isPrenatal ? 0 : 1,
      data.guardian_name,
      data.guardian_phone,
      data.guardian_email || null,
      data.notes || null,
      isPrenatal ? 'esperando_nacimiento' : 'pendiente'
    ]
  );

  return {
    id: r.insertId,
    status: isPrenatal
      ? 'esperando_nacimiento'
      : 'pendiente'
  };
},


  async list(status) {
    let sql = 'SELECT * FROM preinscriptions';
    const params = [];

    if (status) {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      'SELECT * FROM preinscriptions WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async approve(id, reviewerId) {
    await pool.query(
      `UPDATE preinscriptions
       SET status='aprobada',
       reviewed_by=?,
       reviewed_at=NOW()
       WHERE id=? AND status='pendiente'`,
      [reviewerId, id]
    );
  },

  async reject(id, reviewerId, reason) {
    await pool.query(
      `UPDATE preinscriptions
       SET status='rechazada',
       reviewed_by=?,
       reviewed_at=NOW(),
       rejection_reason=?
       WHERE id=? AND status='pendiente'`,
      [reviewerId, id, reason]
    );
  }
};
