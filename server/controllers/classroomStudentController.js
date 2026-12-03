import { ClassroomModel } from '../models/classroom.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';
import { ChildModel } from '../models/child.js';
import { validateChildForClassroom } from '../utils/classroomAssignment.js';

export const assignStudent = async (req, res) => {
  try {
    const { child_id, notes } = req.body;
    if (!child_id) return res.status(400).json({ message: 'El menor es obligatorio' });

    const classroom = await ClassroomModel.findById(req.params.id);
    const child = await ChildModel.findById(child_id);
    if (!child) return res.status(404).json({ message: 'Menor no encontrado' });

    const v = await validateChildForClassroom(child, classroom);
    if (!v.ok) return res.status(v.status).json({ message: v.reason });

    // v.current = asignación previa (si existe)
    await ClassroomStudentModel.moveToClassroom({
      child_id,
      to_classroom_id: classroom.id,
      assigned_by: req.user.id,
      notes,
    });

    res.status(201).json({
      message: v.current
        ? `Menor reasignado desde ${v.current.classroom_code}`
        : 'Menor asignado al salón',
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const unassignStudent = async (req, res) => {
  try {
    const { childId } = req.params;
    const current = await ClassroomStudentModel.activeForChild(childId);
    if (!current) return res.status(404).json({ message: 'El menor no está en ningún salón' });
    if (current.classroom_id !== Number(req.params.id)) {
      return res.status(409).json({ message: 'El menor no está en este salón' });
    }
    await ClassroomStudentModel.unassign(childId);
    res.json({ message: 'Menor removido del salón' });
  } catch (e) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const getChildClassroom = async (req, res) => {
  try {
    const current = await ClassroomStudentModel.activeForChild(req.params.childId);
    res.json({ classroom: current });
  } catch (e) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

/** Listado global de niños y su salón actual (para la pantalla de asignación) */
export const listChildrenWithClassroom = async (req, res) => {
  try {
    const { pool } = await import('../config/db.js');
    const [rows] = await pool.query(
      `SELECT ch.id, ch.first_name, ch.last_name, ch.birth_date, ch.gender, ch.status,
              cs.classroom_id, c.code AS classroom_code, c.name AS classroom_name
       FROM children ch
       LEFT JOIN classroom_students cs
         ON cs.child_id = ch.id AND cs.unassigned_at IS NULL
       LEFT JOIN classrooms c ON c.id = cs.classroom_id
       ORDER BY ch.last_name, ch.first_name`
    );
    res.json({ children: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};