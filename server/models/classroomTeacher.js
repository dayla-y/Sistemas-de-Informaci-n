import { pool } from '../config/db.js';

export const ClassroomTeacherModel = {
  /** Listado global de asignaciones activas (admin) */
  async listActive() {
    const [rows] = await pool.query(
      `SELECT ct.id, ct.classroom_id, ct.user_id, ct.role, ct.assigned_at,
              u.name AS user_name, u.email, u.role AS user_role,
              c.code AS classroom_code, c.name AS classroom_name,
              ac.name AS category_name, ac.max_children_per_teacher
       FROM classroom_teachers ct
       JOIN users u ON u.id = ct.user_id
       JOIN classrooms c ON c.id = ct.classroom_id
       JOIN age_categories ac ON ac.id = c.age_category_id
       WHERE ct.unassigned_at IS NULL
       ORDER BY c.code, ct.role DESC, u.name`
    );
    return rows;
  },

  /** Asignaciones activas de un salón */
  async activeForClassroom(classroomId) {
    const [rows] = await pool.query(
      `SELECT ct.id, ct.user_id, ct.role, ct.assigned_at,
              u.name AS user_name, u.email, u.role AS user_role
       FROM classroom_teachers ct
       JOIN users u ON u.id = ct.user_id
       WHERE ct.classroom_id = ? AND ct.unassigned_at IS NULL
       ORDER BY ct.role DESC, ct.assigned_at`,
      [classroomId]
    );
    return rows;
  },

  /** Salones activos de un usuario (para "mi salón") */
  async activeForUser(userId) {
    const [rows] = await pool.query(
      `SELECT ct.id, ct.classroom_id, ct.role,
              c.code AS classroom_code, c.name AS classroom_name,
              ac.name AS category_name, c.capacity,
              (SELECT COUNT(*) FROM classroom_students cs
               WHERE cs.classroom_id = c.id AND cs.unassigned_at IS NULL) AS enrolled_count
       FROM classroom_teachers ct
       JOIN classrooms c ON c.id = ct.classroom_id
       JOIN age_categories ac ON ac.id = c.age_category_id
       WHERE ct.user_id = ? AND ct.unassigned_at IS NULL
       ORDER BY c.code`,
      [userId]
    );
    return rows;
  },

  /** Devuelve el encargado activo del salón (o null) */
  async activeEncargado(classroomId) {
    const [rows] = await pool.query(
      `SELECT ct.*, u.name AS user_name
       FROM classroom_teachers ct
       JOIN users u ON u.id = ct.user_id
       WHERE ct.classroom_id = ? AND ct.role = 'encargado'
         AND ct.unassigned_at IS NULL
       LIMIT 1`,
      [classroomId]
    );
    return rows[0] || null;
  },

  /**
   * Asigna un usuario a un salón.
   * - Si role = 'encargado', cierra el encargado previo del salón.
   * - Cierra cualquier asignación activa previa del usuario (en cualquier salón).
   * - Inserta la nueva asignación.
   */
  async assign({ classroom_id, user_id, role, assigned_by }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Cierra asignación activa previa del usuario (en cualquier salón)
      await conn.query(
        `UPDATE classroom_teachers SET unassigned_at = NOW()
         WHERE user_id = ? AND unassigned_at IS NULL`,
        [user_id]
      );

      // Si va como encargado, cierra al encargado previo de ese salón
      if (role === 'encargado') {
        await conn.query(
          `UPDATE classroom_teachers SET unassigned_at = NOW()
           WHERE classroom_id = ? AND role = 'encargado' AND unassigned_at IS NULL`,
          [classroom_id]
        );
      }

      const [r] = await conn.query(
        `INSERT INTO classroom_teachers (classroom_id, user_id, role, assigned_by)
         VALUES (?, ?, ?, ?)`,
        [classroom_id, user_id, role, assigned_by]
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

  /** Desasigna a un usuario de un salón (soft delete) */
  async unassign(classroomId, userId) {
    await pool.query(
      `UPDATE classroom_teachers SET unassigned_at = NOW()
       WHERE classroom_id = ? AND user_id = ? AND unassigned_at IS NULL`,
      [classroomId, userId]
    );
  },

  /** Cambia el rol (encargado ↔ auxiliar) dentro del mismo salón */
  async changeRole(classroomId, userId, newRole) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      if (newRole === 'encargado') {
        // Cierra al encargado actual (si hay otro)
        await conn.query(
          `UPDATE classroom_teachers SET unassigned_at = NOW()
           WHERE classroom_id = ? AND role = 'encargado'
             AND unassigned_at IS NULL AND user_id <> ?`,
          [classroomId, userId]
        );
      }
      await conn.query(
        `UPDATE classroom_teachers SET role = ?
         WHERE classroom_id = ? AND user_id = ? AND unassigned_at IS NULL`,
        [newRole, classroomId, userId]
      );
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },
};