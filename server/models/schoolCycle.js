import { pool } from '../config/db.js';

export const SchoolCycleModel = {
  async listAll() {
    const [rows] = await pool.query('SELECT * FROM school_cycles ORDER BY start_date DESC');
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM school_cycles WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findActive() {
    const [rows] = await pool.query(
      'SELECT * FROM school_cycles WHERE is_active = 1 ORDER BY start_date DESC LIMIT 1'
    );
    return rows[0] || null;
  },

  async create({ name, start_date, end_date }) {
    const [r] = await pool.query(
      'INSERT INTO school_cycles (name, start_date, end_date) VALUES (?, ?, ?)',
      [name, start_date, end_date]
    );
    return { id: r.insertId };
  },
};