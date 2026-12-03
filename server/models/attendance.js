import { pool } from '../config/db.js';

export const AttendanceModel = {
  /** Registra o actualiza la asistencia del día (idempotente por child+fecha) */
  async upsert({
    child_id, classroom_id, cycle_id, attendance_date,
    status, notified_in_advance, notification_method, notified_at,
    checkin_at, checkout_at, minutes_late, notes, registered_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO attendance
        (child_id, classroom_id, cycle_id, attendance_date, status,
         notified_in_advance, notification_method, notified_at,
         checkin_at, checkout_at, minutes_late, notes, registered_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         classroom_id = VALUES(classroom_id),
         status = VALUES(status),
         notified_in_advance = VALUES(notified_in_advance),
         notification_method = VALUES(notification_method),
         notified_at = VALUES(notified_at),
         checkin_at = VALUES(checkin_at),
         checkout_at = VALUES(checkout_at),
         minutes_late = VALUES(minutes_late),
         notes = VALUES(notes),
         registered_by = VALUES(registered_by)`,
      [child_id, classroom_id || null, cycle_id, attendance_date, status,
       notified_in_advance ? 1 : 0, notification_method || null, notified_at || null,
       checkin_at || null, checkout_at || null, minutes_late || null,
       notes || null, registered_by]
    );
    // Si fue INSERT, insertId; si UPDATE, no lo es. Buscamos por clave.
    const [rows] = await pool.query(
      'SELECT * FROM attendance WHERE child_id = ? AND attendance_date = ?',
      [child_id, attendance_date]
    );
    return rows[0];
  },

  async findByChildAndDate(childId, date) {
    const [rows] = await pool.query(
      'SELECT * FROM attendance WHERE child_id = ? AND attendance_date = ?',
      [childId, date]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM attendance WHERE id = ?', [id]);
    return rows[0] || null;
  },

  /** Asistencia de un salón en una fecha */
  async listByClassroomDate(classroomId, date) {
    const [rows] = await pool.query(
      `SELECT a.*, ch.first_name, ch.last_name
       FROM attendance a
       JOIN children ch ON ch.id = a.child_id
       WHERE a.classroom_id = ? AND a.attendance_date = ?
       ORDER BY ch.last_name, ch.first_name`,
      [classroomId, date]
    );
    return rows;
  },

  /** Historial de un menor (para ver faltas/retardos) */
  async listByChild(childId, { from, to } = {}) {
    const where = ['child_id = ?'];
    const params = [childId];
    if (from) { where.push('attendance_date >= ?'); params.push(from); }
    if (to)   { where.push('attendance_date <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT * FROM attendance WHERE ${where.join(' AND ')}
       ORDER BY attendance_date DESC`,
      params
    );
    return rows;
  },

  /** Marca reporte a autoridad (admin) */
  async reportToAuthority(id, userId) {
    await pool.query(
      `UPDATE attendance
       SET report_to_authority = 1, reported_at = NOW(), reported_by = ?
       WHERE id = ?`,
      [userId, id]
    );
  },

  /** Detecta inasistencias sin aviso (para disparar reporte a autoridad) */
  async listUnnotifiedAbsences({ cycleId, date }) {
    const [rows] = await pool.query(
      `SELECT a.*, ch.first_name, ch.last_name
       FROM attendance a
       JOIN children ch ON ch.id = a.child_id
       WHERE a.cycle_id = ?
         AND a.attendance_date = ?
         AND a.status = 'ausente_injustificado'
         AND a.notified_in_advance = 0
         AND a.report_to_authority = 0
       ORDER BY ch.last_name`,
      [cycleId, date]
    );
    return rows;
  },
};