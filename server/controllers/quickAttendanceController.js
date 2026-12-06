// controllers/quickAttendanceController.js
import { pool } from '../config/db.js';
import { ClassroomTeacherModel } from '../models/classroomTeacher.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';

export const getQuickAttendanceList = async (req, res) => {
  try {
    const user = req.user;
    const today = new Date().toISOString().slice(0, 10);
    let childrenData = [];

    // controllers/quickAttendanceController.js
    if (user.role === 'admin') {
      // ADMIN: Ve a todos los niños activos y su estado actual
      const [rows] = await pool.query(`
        SELECT ch.id, ch.first_name, ch.last_name, ch.birth_date,
               (SELECT id FROM checkins WHERE child_id = ch.id AND checked_out_at IS NULL ORDER BY checked_in_at DESC LIMIT 1) AS active_checkin_id,
               (SELECT checked_in_at FROM checkins WHERE child_id = ch.id ORDER BY checked_in_at DESC LIMIT 1) AS last_checkin_at,
               (SELECT checked_out_at FROM checkins WHERE child_id = ch.id ORDER BY checked_in_at DESC LIMIT 1) AS last_checkout_at,
               c.code AS classroom_code,
               -- NUEVO: Buscamos si ya se generó el PDF hoy
               (SELECT id FROM daily_summary_pdfs WHERE child_id = ch.id AND summary_date = ? AND status = 'generado' ORDER BY generated_at DESC LIMIT 1) AS pdf_id
        FROM children ch
        LEFT JOIN classroom_students cs ON cs.child_id = ch.id AND cs.unassigned_at IS NULL
        LEFT JOIN classrooms c ON c.id = cs.classroom_id
        WHERE ch.status = 'activo'
        ORDER BY ch.last_name, ch.first_name
      `, [today]);
      childrenData = rows;
    } 
    else if (user.role === 'cuidador') {
      // CUIDADOR: Ve a los niños de SU salón
      const myClassrooms = await ClassroomTeacherModel.activeForUser(user.id);
      if (myClassrooms.length === 0) return res.json({ children: [] });
      
      const classroomId = myClassrooms[0].classroom_id;
      
      const [rows] = await pool.query(`
        SELECT ch.id, ch.first_name, ch.last_name, ch.birth_date,
               c.code AS classroom_code,
               a.status AS attendance_status,
               a.id AS attendance_id
        FROM children ch
        JOIN classroom_students cs ON cs.child_id = ch.id AND cs.unassigned_at IS NULL
        JOIN classrooms c ON c.id = cs.classroom_id
        LEFT JOIN attendance a ON a.child_id = ch.id AND a.attendance_date = ?
        WHERE ch.status = 'activo' AND cs.classroom_id = ?
        ORDER BY ch.last_name, ch.first_name
      `, [today, classroomId]);
      
      childrenData = rows;
    }
    else if (user.role === 'enfermeria') {
      // ENFERMERÍA: Ve a los niños con medicamentos activos hoy
      const [rows] = await pool.query(`
        SELECT DISTINCT ch.id, ch.first_name, ch.last_name,
               c.code AS classroom_code,
               COUNT(md.id) AS pending_doses
        FROM children ch
        JOIN medications m ON m.child_id = ch.id AND m.is_active = 1 AND m.start_date <= ? AND (m.end_date IS NULL OR m.end_date >= ?)
        JOIN medication_doses md ON md.medication_id = m.id AND md.dose_date = ? AND md.status = 'pendiente'
        LEFT JOIN classroom_students cs ON cs.child_id = ch.id AND cs.unassigned_at IS NULL
        LEFT JOIN classrooms c ON c.id = cs.classroom_id
        WHERE ch.status = 'activo'
        GROUP BY ch.id, ch.first_name, ch.last_name, c.code
        ORDER BY ch.last_name, ch.first_name
      `, [today, today, today]);
      
      childrenData = rows;
    }

    return res.json({ children: childrenData });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error al obtener la lista rápida' });
  }
};