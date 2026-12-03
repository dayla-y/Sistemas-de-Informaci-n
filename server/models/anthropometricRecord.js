import { pool } from '../config/db.js';

export const AnthropometricRecordModel = {
  async findForMonth(childId, year, month) {
    const [rows] = await pool.query(
      `SELECT * FROM anthropometric_records
       WHERE child_id = ? AND record_year = ? AND record_month = ?`,
      [childId, year, month]
    );
    return rows[0] || null;
  },

  async create({
    child_id, record_date, record_year, record_month,
    weight_kg, height_cm, weight_percentile, height_percentile,
    bmi, measured_by, notes,
  }) {
    const [r] = await pool.query(
      `INSERT INTO anthropometric_records
        (child_id, record_date, record_year, record_month,
         weight_kg, height_cm, weight_percentile, height_percentile,
         bmi, measured_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, record_date, record_year, record_month,
       weight_kg, height_cm,
       weight_percentile || null, height_percentile || null,
       bmi || null, measured_by, notes || null]
    );
    return { id: r.insertId };
  },

  async update(id, fields) {
    const allowed = ['weight_kg','height_cm','weight_percentile','height_percentile','bmi','notes'];
    const keys = Object.keys(fields).filter(k => allowed.includes(k));
    if (!keys.length) return null;
    const set = keys.map(k => `${k} = ?`).join(', ');
    await pool.query(
      `UPDATE anthropometric_records SET ${set} WHERE id = ?`,
      [...keys.map(k => fields[k]), id]
    );
    return { id };
  },

  async listByChild(childId, { from, to } = {}) {
    const where = ['child_id = ?'];
    const params = [childId];
    if (from) { where.push('record_date >= ?'); params.push(from); }
    if (to)   { where.push('record_date <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT ar.*, u.name AS measured_by_name
       FROM anthropometric_records ar
       JOIN users u ON u.id = ar.measured_by
       WHERE ${where.join(' AND ')}
       ORDER BY ar.record_date DESC`,
      params
    );
    return rows;
  },

  async lastForChild(childId) {
    const [rows] = await pool.query(
      `SELECT * FROM anthropometric_records
       WHERE child_id = ?
       ORDER BY record_date DESC LIMIT 1`,
      [childId]
    );
    return rows[0] || null;
  },

  async listByMonth(year, month) {
    const [rows] = await pool.query(
      `SELECT ar.*, ch.first_name, ch.last_name
       FROM anthropometric_records ar
       JOIN children ch ON ch.id = ar.child_id
       WHERE ar.record_year = ? AND ar.record_month = ?
       ORDER BY ch.last_name`,
      [year, month]
    );
    return rows;
  },
};