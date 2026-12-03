import { pool } from '../config/db.js';

export const CheckinModel = {
  async create({
    child_id, checked_in_by, dropped_off_by, dropped_off_relationship,
    dropped_off_id_number, age_months_at_checkin,
    has_visible_injuries, injuries_notes, status = 'recibido', rejection_reason = null,
  }) {
    const [r] = await pool.query(
      `INSERT INTO checkins
        (child_id, checked_in_by, dropped_off_by, dropped_off_relationship,
         dropped_off_id_number, age_months_at_checkin, has_visible_injuries,
         injuries_notes, status, rejection_reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, checked_in_by, dropped_off_by, dropped_off_relationship,
       dropped_off_id_number || null, age_months_at_checkin,
       has_visible_injuries ? 1 : 0, injuries_notes || null, status, rejection_reason]
    );
    return { id: r.insertId };
  },

  async addInjury(checkinId, { body_zone, injury_type, severity, description, photo_url }) {
    const [r] = await pool.query(
      `INSERT INTO checkin_injuries
        (checkin_id, body_zone, injury_type, severity, description, photo_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [checkinId, body_zone, injury_type, severity, description || null, photo_url || null]
    );
    return { id: r.insertId };
  },

  async listByChild(childId) {
    const [rows] = await pool.query(
      `SELECT c.*, u.name AS received_by_name
       FROM checkins c JOIN users u ON u.id = c.checked_in_by
       WHERE c.child_id = ? ORDER BY c.checked_in_at DESC`,
      [childId]
    );
    if (!rows.length) return [];
    const ids = rows.map(r => r.id);
    const [injuries] = await pool.query(
      `SELECT * FROM checkin_injuries WHERE checkin_id IN (?) ORDER BY id`,
      [ids]
    );
    const byCheckin = new Map();
    for (const inj of injuries) {
      if (!byCheckin.has(inj.checkin_id)) byCheckin.set(inj.checkin_id, []);
      byCheckin.get(inj.checkin_id).push(inj);
    }
    return rows.map(r => ({ ...r, injuries: byCheckin.get(r.id) || [] }));
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM checkins WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async checkout(id, { picked_up_by, checked_out_by }) {
    await pool.query(
      `UPDATE checkins SET checked_out_at = NOW(), checked_out_by = ?, picked_up_by = ?
       WHERE id = ? AND checked_out_at IS NULL`,
      [checked_out_by, picked_up_by, id]
    );
  },
  async addSupply(checkinId, { supply_type_id, quantity_delivered, is_sufficient }) {
  await pool.query(
    `INSERT INTO checkin_supplies (checkin_id, supply_type_id, quantity_delivered, is_sufficient)
     VALUES (?, ?, ?, ?)`,
    [checkinId, supply_type_id, quantity_delivered, is_sufficient ? 1 : 0]
  );
},
};