import { pool } from '../config/db.js';

export const ClassroomStudentModel = {
  async activeForClassroom(classroomId) {
    const [rows] = await pool.query(
      `SELECT cs.*, ch.first_name, ch.last_name, ch.birth_date
       FROM classroom_students cs
       JOIN children ch ON ch.id = cs.child_id
       WHERE cs.classroom_id = ? AND cs.unassigned_at IS NULL
       ORDER BY ch.last_name`,
      [classroomId]
    );
    return rows;
  },

  async activeForChild(childId) {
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

  async assign({ classroom_id, child_id, assigned_by, notes }) {
    // Cierra cualquier asignación activa previa del niño
    await pool.query(
      `UPDATE classroom_students SET unassigned_at = NOW()
       WHERE child_id = ? AND unassigned_at IS NULL`,
      [child_id]
    );
    const [r] = await pool.query(
      `INSERT INTO classroom_students (classroom_id, child_id, assigned_by, notes)
       VALUES (?, ?, ?, ?)`,
      [classroom_id, child_id, assigned_by, notes || null]
    );
    return { id: r.insertId };
  },

  async unassign(childId) {
    await pool.query(
      `UPDATE classroom_students SET unassigned_at = NOW()
       WHERE child_id = ? AND unassigned_at IS NULL`,
      [childId]
    );
  },

  async moveToClassroom({ child_id, to_classroom_id, assigned_by, notes }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE classroom_students SET unassigned_at = NOW()
         WHERE child_id = ? AND unassigned_at IS NULL`,
        [child_id]
      );
      const [r] = await conn.query(
        `INSERT INTO classroom_students (classroom_id, child_id, assigned_by, notes)
         VALUES (?, ?, ?, ?)`,
        [to_classroom_id, child_id, assigned_by, notes || null]
      );
      await conn.commit();
      return { id: r.insertId };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },
};