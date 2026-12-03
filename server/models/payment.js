import { pool } from '../config/db.js';
import { mondayOf, toISODate } from '../utils/weeks.js';

const WEEKLY_AMOUNT = 500;

export const PaymentModel = {
  async ensureWeeksUpToToday(childId, startDate) {
    const startMonday = toISODate(mondayOf(startDate));
    const todayMonday = toISODate(mondayOf(new Date()));

    const [existing] = await pool.query(
      'SELECT week_start FROM payments WHERE child_id = ?',
      [childId]
    );
    const have = new Set(existing.map(r => toISODate(new Date(r.week_start))));

    const toInsert = [];
    let cur = new Date(startMonday);
    const end = new Date(todayMonday);
    while (cur <= end) {
      const iso = toISODate(cur);
      if (!have.has(iso)) toInsert.push([childId, iso, WEEKLY_AMOUNT]);
      cur = new Date(cur.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
    if (!toInsert.length) return;

    await pool.query(
      'INSERT IGNORE INTO payments (child_id, week_start, amount) VALUES ?',
      [toInsert]
    );
  },

  async listByChild(childId) {
    const [rows] = await pool.query(
      `SELECT id, child_id, week_start, amount, paid, paid_at, notes
       FROM payments WHERE child_id = ? ORDER BY week_start`,
      [childId]
    );
    return rows;
  },

  async markPaid(id, userId, notes) {
    await pool.query(
      `UPDATE payments SET paid = 1, paid_at = NOW(), paid_by = ?, notes = ?
       WHERE id = ?`,
      [userId, notes || null, id]
    );
  },

  async markUnpaid(id) {
    await pool.query(
      'UPDATE payments SET paid = 0, paid_at = NULL, paid_by = NULL WHERE id = ?',
      [id]
    );
  },

  async summary(childId) {
    const [rows] = await pool.query(
      `SELECT
         COUNT(*) AS total_weeks,
         SUM(paid = 1) AS paid_weeks,
         SUM(paid = 0) AS unpaid_weeks,
         SUM(CASE WHEN paid = 0 THEN amount ELSE 0 END) AS total_owed,
         SUM(CASE WHEN paid = 1 THEN amount ELSE 0 END) AS total_paid
       FROM payments WHERE child_id = ?`,
      [childId]
    );
    const r = rows[0] || {};
    return {
      totalWeeks: Number(r.total_weeks || 0),
      paidWeeks: Number(r.paid_weeks || 0),
      unpaidWeeks: Number(r.unpaid_weeks || 0),
      totalOwed: Number(r.total_owed || 0),
      totalPaid: Number(r.total_paid || 0),
    };
  }
};