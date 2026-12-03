import { pool } from '../config/db.js';

export const ClassroomModel = {
  async list({ cycleId, categoryId, activeOnly = true } = {}) {
    const where = [];
    const params = [];
    if (cycleId)    { where.push('c.cycle_id = ?');        params.push(cycleId); }
    if (categoryId) { where.push('c.age_category_id = ?'); params.push(categoryId); }
    if (activeOnly) { where.push('c.is_active = 1'); }

    const [rows] = await pool.query(
      `SELECT c.*, ac.code AS category_code, ac.name AS category_name,
              sc.name AS cycle_name,
              (SELECT COUNT(*) FROM classroom_students cs
               WHERE cs.classroom_id = c.id AND cs.unassigned_at IS NULL) AS enrolled_count,
              (SELECT u.id FROM classroom_teachers ct
               JOIN users u ON u.id = ct.user_id
               WHERE ct.classroom_id = c.id AND ct.unassigned_at IS NULL
               ORDER BY ct.assigned_at DESC LIMIT 1) AS teacher_id,
              (SELECT u.name FROM classroom_teachers ct
               JOIN users u ON u.id = ct.user_id
               WHERE ct.classroom_id = c.id AND ct.unassigned_at IS NULL
               ORDER BY ct.assigned_at DESC LIMIT 1) AS teacher_name
       FROM classrooms c
       JOIN age_categories ac ON ac.id = c.age_category_id
       JOIN school_cycles sc ON sc.id = c.cycle_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY sc.start_date DESC, ac.min_months, c.code`,
      params
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM classrooms WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create({ code, name, age_category_id, cycle_id, capacity, notes, created_by }) {
    const [r] = await pool.query(
      `INSERT INTO classrooms (code, name, age_category_id, cycle_id, capacity, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [code, name, age_category_id, cycle_id, capacity || 10, notes || null, created_by]
    );
    return { id: r.insertId };
  },

  async update(id, fields) {
    const allowed = ['name', 'capacity', 'notes', 'is_active'];
    const keys = Object.keys(fields).filter(k => allowed.includes(k));
    if (!keys.length) return null;
    const set = keys.map(k => `${k} = ?`).join(', ');
    await pool.query(`UPDATE classrooms SET ${set} WHERE id = ?`,
      [...keys.map(k => fields[k]), id]);
    return { id };
  },

  async countEnrolled(classroomId) {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS total FROM classroom_students WHERE classroom_id = ? AND unassigned_at IS NULL',
      [classroomId]
    );
    return rows[0].total;
  },

  async listStudents(classroomId) {
    const [rows] = await pool.query(
      `SELECT cs.id, cs.child_id, cs.assigned_at, cs.notes,
              ch.first_name, ch.last_name, ch.birth_date, ch.gender, ch.status
       FROM classroom_students cs
       JOIN children ch ON ch.id = cs.child_id
       WHERE cs.classroom_id = ? AND cs.unassigned_at IS NULL
       ORDER BY ch.last_name, ch.first_name`,
      [classroomId]
    );
    return rows;
  },

  async activeClassroomForChild(childId) {
    const [rows] = await pool.query(
      `SELECT cs.*, c.code AS classroom_code, c.name AS classroom_name
       FROM classroom_students cs
       JOIN classrooms c ON c.id = cs.classroom_id
       WHERE cs.child_id = ? AND cs.unassigned_at IS NULL
       LIMIT 1`,
      [childId]
    );
    return rows[0] || null;
  },
};