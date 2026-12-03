import { pool } from '../config/db.js';

export const AgeCategoryModel = {
  async listAll() {
    const [cats] = await pool.query('SELECT * FROM age_categories ORDER BY min_months');
    const [caps] = await pool.query('SELECT * FROM age_category_capabilities');
    const byCat = new Map();
    for (const c of caps) {
      if (!byCat.has(c.age_category_id)) byCat.set(c.age_category_id, []);
      byCat.get(c.age_category_id).push(c);
    }
    return cats.map(cat => ({ ...cat, capabilities: byCat.get(cat.id) || [] }));
  },

  async findByCode(code) {
    const [rows] = await pool.query('SELECT * FROM age_categories WHERE code = ?', [code]);
    if (!rows.length) return null;
    const cat = rows[0];
    const [caps] = await pool.query(
      'SELECT * FROM age_category_capabilities WHERE age_category_id = ?',
      [cat.id]
    );
    return { ...cat, capabilities: caps };
  },

  async forMonths(months) {
    const [rows] = await pool.query(
      `SELECT * FROM age_categories
       WHERE min_months <= ? AND max_months >= ?
       ORDER BY min_months LIMIT 1`,
      [months, months]
    );
    if (!rows.length) return null;
    const cat = rows[0];
    const [caps] = await pool.query(
      'SELECT * FROM age_category_capabilities WHERE age_category_id = ?',
      [cat.id]
    );
    return { ...cat, capabilities: caps };
  },
};