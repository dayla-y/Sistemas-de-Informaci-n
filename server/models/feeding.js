import { pool } from '../config/db.js';

export const FeedingModel = {
  // === Horarios ===
  async listSchedules({ ageCategoryId } = {}) {
    const where = ['is_active = 1'];
    const params = [];
    if (ageCategoryId) { where.push('age_category_id = ?'); params.push(ageCategoryId); }
    const [rows] = await pool.query(
      `SELECT ms.*, ac.code AS category_code, ac.name AS category_name
       FROM meal_schedules ms
       JOIN age_categories ac ON ac.id = ms.age_category_id
       WHERE ${where.join(' AND ')}
       ORDER BY ac.min_months, ms.start_time`,
      params
    );
    return rows;
  },

  async schedulesForMonths(months) {
    const [rows] = await pool.query(
      `SELECT ms.*, ac.code AS category_code, ac.name AS category_name
       FROM meal_schedules ms
       JOIN age_categories ac ON ac.id = ms.age_category_id
       WHERE ms.is_active = 1
         AND ac.min_months <= ? AND ac.max_months >= ?
       ORDER BY ms.start_time`,
      [months, months]
    );
    return rows;
  },

  // === Registros de comida ===
  async upsertRecord({
    child_id, classroom_id, cycle_id, meal_schedule_id, meal_date,
    ate, ate_full, asked_extra, extra_served, extra_quantity,
    diet_restriction_id, notes, registered_by,
  }) {
    await pool.query(
      `INSERT INTO meal_records
        (child_id, classroom_id, cycle_id, meal_schedule_id, meal_date,
         ate, ate_full, asked_extra, extra_served, extra_quantity,
         diet_restriction_id, notes, registered_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         ate = VALUES(ate),
         ate_full = VALUES(ate_full),
         asked_extra = VALUES(asked_extra),
         extra_served = VALUES(extra_served),
         extra_quantity = VALUES(extra_quantity),
         diet_restriction_id = VALUES(diet_restriction_id),
         notes = VALUES(notes),
         registered_by = VALUES(registered_by),
         registered_at = CURRENT_TIMESTAMP`,
      [child_id, classroom_id || null, cycle_id, meal_schedule_id, meal_date,
       ate ? 1 : 0, ate_full ? 1 : 0, asked_extra ? 1 : 0, extra_served ? 1 : 0,
       extra_quantity || null, diet_restriction_id || null,
       notes || null, registered_by]
    );
    const [rows] = await pool.query(
      `SELECT * FROM meal_records
       WHERE child_id = ? AND meal_schedule_id = ? AND meal_date = ?`,
      [child_id, meal_schedule_id, meal_date]
    );
    return rows[0];
  },

  async listRecordsByClassroomDate(classroomId, date) {
    const [rows] = await pool.query(
      `SELECT mr.*, ch.first_name, ch.last_name, ms.meal_code, ms.meal_name
       FROM meal_records mr
       JOIN children ch ON ch.id = mr.child_id
       JOIN meal_schedules ms ON ms.id = mr.meal_schedule_id
       WHERE mr.classroom_id = ? AND mr.meal_date = ?
       ORDER BY ms.start_time, ch.last_name`,
      [classroomId, date]
    );
    return rows;
  },

  async listRecordsByChild(childId, { from, to } = {}) {
    const where = ['mr.child_id = ?'];
    const params = [childId];
    if (from) { where.push('mr.meal_date >= ?'); params.push(from); }
    if (to)   { where.push('mr.meal_date <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT mr.*, ms.meal_code, ms.meal_name, ms.location
       FROM meal_records mr
       JOIN meal_schedules ms ON ms.id = mr.meal_schedule_id
       WHERE ${where.join(' AND ')}
       ORDER BY mr.meal_date DESC, ms.start_time`,
      params
    );
    return rows;
  },

  // === Restricciones alimenticias ===
  async listRestrictions(childId, { activeOnly = false } = {}) {
    const where = ['child_id = ?'];
    const params = [childId];
    if (activeOnly) where.push('is_active = 1');
    const [rows] = await pool.query(
      `SELECT * FROM child_diet_restrictions
       WHERE ${where.join(' AND ')}
       ORDER BY valid_from DESC`,
      params
    );
    return rows;
  },

  async activeRestrictionForDate(childId, date) {
    const [rows] = await pool.query(
      `SELECT * FROM child_diet_restrictions
       WHERE child_id = ? AND is_active = 1
         AND valid_from <= ? AND valid_to >= ?
       ORDER BY valid_from DESC LIMIT 1`,
      [childId, date, date]
    );
    return rows[0] || null;
  },

  async createRestriction({
    child_id, restriction_type, description, substitute,
    prescription_ref, prescription_date, valid_from, valid_to, created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO child_diet_restrictions
        (child_id, restriction_type, description, substitute,
         prescription_ref, prescription_date, valid_from, valid_to, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, restriction_type, description, substitute || null,
       prescription_ref, prescription_date, valid_from, valid_to, created_by]
    );
    return { id: r.insertId };
  },

  async deactivateRestriction(id, childId) {
    await pool.query(
      'UPDATE child_diet_restrictions SET is_active = 0 WHERE id = ? AND child_id = ?',
      [id, childId]
    );
  },

  // === Inventario del salón ===
  async listInventory(classroomId) {
    const [rows] = await pool.query(
      `SELECT csi.*, st.code, st.name
       FROM classroom_supply_inventory csi
       JOIN supply_types st ON st.id = csi.supply_type_id
       WHERE csi.classroom_id = ?
       ORDER BY st.id`,
      [classroomId]
    );
    return rows;
  },

  async upsertInventory({ classroom_id, supply_type_id, quantity, min_quantity, updated_by }) {
    await pool.query(
      `INSERT INTO classroom_supply_inventory
        (classroom_id, supply_type_id, quantity, min_quantity, updated_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         quantity = VALUES(quantity),
         min_quantity = VALUES(min_quantity),
         updated_by = VALUES(updated_by)`,
      [classroom_id, supply_type_id, quantity, min_quantity || 0, updated_by]
    );
  },

  async alertLowStock(classroomId) {
    const [rows] = await pool.query(
      `SELECT csi.*, st.name
       FROM classroom_supply_inventory csi
       JOIN supply_types st ON st.id = csi.supply_type_id
       WHERE csi.classroom_id = ?
         AND csi.quantity <= csi.min_quantity`,
      [classroomId]
    );
    return rows;
  },
};