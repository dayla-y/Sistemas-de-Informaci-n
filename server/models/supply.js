import { pool } from '../config/db.js';

export const SupplyModel = {
  async listTypes() {
    const [rows] = await pool.query('SELECT * FROM supply_types WHERE is_active = 1 ORDER BY id');
    return rows;
  },

  async listForChild(childId) {
    const [rows] = await pool.query(
      `SELECT cs.id, cs.child_id, cs.supply_type_id, cs.quantity_required, cs.notes,
              st.code, st.name, st.applies_from_months, st.applies_to_months
       FROM child_supplies cs
       JOIN supply_types st ON st.id = cs.supply_type_id
       WHERE cs.child_id = ? AND cs.is_active = 1
       ORDER BY st.id`,
      [childId]
    );
    return rows;
  },

  async upsertForChild(childId, supplies = []) {
    // Reemplaza el set de insumos obligatorios del niño
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('UPDATE child_supplies SET is_active = 0 WHERE child_id = ?', [childId]);
      for (const s of supplies) {
        if (!s.supply_type_id || !s.quantity_required) continue;
        await conn.query(
          `INSERT INTO child_supplies (child_id, supply_type_id, quantity_required, notes, is_active)
           VALUES (?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE quantity_required = VALUES(quantity_required),
                                   notes = VALUES(notes),
                                   is_active = 1`,
          [childId, s.supply_type_id, s.quantity_required, s.notes || null]
        );
      }
      await conn.commit();
    } catch (e) { await conn.rollback(); throw e; }
    finally { conn.release(); }
  },
};