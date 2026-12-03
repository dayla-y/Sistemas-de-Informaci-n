import { pool } from '../config/db.js';

const MAX_AUTHORIZED = 2;

export const AuthorizedPersonModel = {
  async listByChild(childId) {
    const [rows] = await pool.query(
      `SELECT id, child_id, full_name, relationship, phone, id_number, active
       FROM authorized_persons WHERE child_id = ? AND active = 1
       ORDER BY id`,
      [childId]
    );
    return rows;
  },

  async countActive(childId) {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS total FROM authorized_persons WHERE child_id = ? AND active = 1',
      [childId]
    );
    return rows[0].total;
  },

  async create({ child_id, full_name, relationship, phone, id_number }) {
    const total = await this.countActive(child_id);
    if (total >= MAX_AUTHORIZED) {
      const err = new Error(`Máximo ${MAX_AUTHORIZED} personas autorizadas por niño`);
      err.code = 'LIMIT_REACHED';
      throw err;
    }
    const [r] = await pool.query(
      `INSERT INTO authorized_persons
        (child_id, full_name, relationship, phone, id_number)
       VALUES (?, ?, ?, ?, ?)`,
      [child_id, full_name, relationship, phone, id_number || null]
    );
    return { id: r.insertId };
  },

  async deactivate(id, childId) {
    await pool.query(
      'UPDATE authorized_persons SET active = 0 WHERE id = ? AND child_id = ?',
      [id, childId]
    );
  }
};