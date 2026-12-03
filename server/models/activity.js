import { pool } from '../config/db.js';

export const ActivityModel = {
  async listTypes() {
    const [rows] = await pool.query(
      'SELECT * FROM activity_types WHERE is_active = 1 ORDER BY id'
    );
    return rows;
  },

  async create({
    classroom_id, cycle_id, activity_type_id, title, description,
    scheduled_date, start_time, end_time,
    requires_supplies, supplies_notes, created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO activities
        (classroom_id, cycle_id, activity_type_id, title, description,
         scheduled_date, start_time, end_time,
         requires_supplies, supplies_notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [classroom_id, cycle_id, activity_type_id, title, description || null,
       scheduled_date, start_time || null, end_time || null,
       requires_supplies ? 1 : 0, supplies_notes || null, created_by]
    );
    return { id: r.insertId };
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT a.*, at.name AS type_name, at.code AS type_code,
              c.code AS classroom_code, c.name AS classroom_name
       FROM activities a
       JOIN activity_types at ON at.id = a.activity_type_id
       JOIN classrooms c ON c.id = a.classroom_id
       WHERE a.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async list({ classroomId, cycleId, date, status } = {}) {
    const where = [];
    const params = [];
    if (classroomId) { where.push('a.classroom_id = ?'); params.push(classroomId); }
    if (cycleId)     { where.push('a.cycle_id = ?');     params.push(cycleId); }
    if (date)        { where.push('a.scheduled_date = ?'); params.push(date); }
    if (status)      { where.push('a.status = ?');        params.push(status); }

    const [rows] = await pool.query(
      `SELECT a.*, at.name AS type_name, at.code AS type_code,
              c.code AS classroom_code, c.name AS classroom_name,
              (SELECT COUNT(*) FROM activity_participation ap
               WHERE ap.activity_id = a.id AND ap.participated = 1) AS participated_count
       FROM activities a
       JOIN activity_types at ON at.id = a.activity_type_id
       JOIN classrooms c ON c.id = a.classroom_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY a.scheduled_date DESC, a.start_time`,
      params
    );
    return rows;
  },

  async updateStatus(id, status) {
    await pool.query(
      'UPDATE activities SET status = ? WHERE id = ?',
      [status, id]
    );
  },

  // === Participación ===

  async upsertParticipation({
    activity_id, child_id, participated, notes, registered_by,
  }) {
    await pool.query(
      `INSERT INTO activity_participation
        (activity_id, child_id, participated, notes, registered_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         participated = VALUES(participated),
         notes = VALUES(notes),
         registered_by = VALUES(registered_by),
         registered_at = CURRENT_TIMESTAMP`,
      [activity_id, child_id, participated ? 1 : 0, notes || null, registered_by]
    );
  },

  async listParticipation(activityId) {
    const [rows] = await pool.query(
      `SELECT ap.*, ch.first_name, ch.last_name
       FROM activity_participation ap
       JOIN children ch ON ch.id = ap.child_id
       WHERE ap.activity_id = ?
       ORDER BY ch.last_name, ch.first_name`,
      [activityId]
    );
    return rows;
  },

  async listChildParticipation(childId) {
    const [rows] = await pool.query(
      `SELECT ap.*, a.title, a.scheduled_date, at.name AS type_name
       FROM activity_participation ap
       JOIN activities a ON a.id = ap.activity_id
       JOIN activity_types at ON at.id = a.activity_type_id
       WHERE ap.child_id = ?
       ORDER BY a.scheduled_date DESC`,
      [childId]
    );
    return rows;
  },
};