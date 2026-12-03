import { pool } from '../config/db.js';

export const NursingInterventionModel = {
  async create({
    child_id, classroom_id, intervention_date, intervention_time,
    category, description, product_name, dose,
    administered_by, parents_notified, notes,
  }) {
    const [r] = await pool.query(
      `INSERT INTO nursing_interventions
        (child_id, classroom_id, intervention_date, intervention_time,
         category, description, product_name, dose,
         administered_by, parents_notified, parents_notified_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, classroom_id || null, intervention_date, intervention_time,
       category, description, product_name || null, dose || null,
       administered_by, parents_notified ? 1 : 0,
       parents_notified ? new Date() : null, notes || null]
    );
    return { id: r.insertId };
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT ni.*, ch.first_name, ch.last_name, u.name AS administered_by_name
       FROM nursing_interventions ni
       JOIN children ch ON ch.id = ni.child_id
       JOIN users u ON u.id = ni.administered_by
       WHERE ni.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async listByChild(childId, { from, to } = {}) {
    const where = ['child_id = ?'];
    const params = [childId];
    if (from) { where.push('intervention_date >= ?'); params.push(from); }
    if (to)   { where.push('intervention_date <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT * FROM nursing_interventions
       WHERE ${where.join(' AND ')}
       ORDER BY intervention_date DESC, intervention_time DESC`,
      params
    );
    return rows;
  },

  async listByDate(date) {
    const [rows] = await pool.query(
      `SELECT ni.*, ch.first_name, ch.last_name, u.name AS administered_by_name
       FROM nursing_interventions ni
       JOIN children ch ON ch.id = ni.child_id
       JOIN users u ON u.id = ni.administered_by
       WHERE ni.intervention_date = ?
       ORDER BY ni.intervention_time DESC`,
      [date]
    );
    return rows;
  },
};