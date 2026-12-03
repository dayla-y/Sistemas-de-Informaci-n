import { ClassroomTeacherModel } from '../models/classroomTeacher.js';
import { ClassroomModel } from '../models/classroom.js';
import { UserModel } from '../models/user.js';

const VALID_ROLES = ['encargado', 'auxiliar'];
const APT_USER_ROLES = ['admin', 'enfermeria', 'cuidador'];

export const listAssignments = async (_req, res) => {
  const assignments = await ClassroomTeacherModel.listActive();
  res.json({ assignments });
};

export const listClassroomTeachers = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    const teachers = await ClassroomTeacherModel.activeForClassroom(req.params.id);
    res.json({ teachers });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const assignTeacher = async (req, res) => {
  try {
    const { user_id, role = 'auxiliar' } = req.body;

    if (!user_id) return res.status(400).json({ message: 'El usuario es obligatorio' });
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Rol inválido (encargado o auxiliar)' });
    }

    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    if (!classroom.is_active) {
      return res.status(409).json({ message: 'El salón está inactivo' });
    }

    const user = await UserModel.findById(user_id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
    if (!APT_USER_ROLES.includes(user.role)) {
      return res.status(400).json({
        message: 'El usuario no tiene un rol apto para ser responsable o auxiliar',
      });
    }

    // Validación de negocio: si ya es encargado activo de OTRO salón, avisamos
    const currentAssignments = await ClassroomTeacherModel.activeForUser(user_id);
    const activeInAnother = currentAssignments.find(
      a => a.classroom_id !== Number(req.params.id)
    );
    if (activeInAnother) {
      return res.status(409).json({
        message: `${user.name} ya está asignado activamente al salón ${activeInAnother.classroom_code}. Desasígnalo primero.`,
      });
    }

    // Si ya está en este salón, no duplicamos
    const alreadyHere = currentAssignments.find(
      a => a.classroom_id === Number(req.params.id)
    );
    if (alreadyHere) {
      return res.status(409).json({
        message: `${user.name} ya está asignado a este salón como ${alreadyHere.role}`,
      });
    }

    await ClassroomTeacherModel.assign({
      classroom_id: req.params.id,
      user_id,
      role,
      assigned_by: req.user.id,
    });

    res.status(201).json({ message: `Asignado como ${role}` });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const changeTeacherRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Rol inválido' });
    }

    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });

    const teachers = await ClassroomTeacherModel.activeForClassroom(req.params.id);
    const current = teachers.find(t => t.user_id === Number(req.params.userId));
    if (!current) {
      return res.status(404).json({ message: 'El usuario no está asignado a este salón' });
    }
    if (current.role === role) {
      return res.status(409).json({ message: `El usuario ya es ${role}` });
    }

    await ClassroomTeacherModel.changeRole(req.params.id, req.params.userId, role);
    res.json({ message: `Rol cambiado a ${role}` });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const unassignTeacher = async (req, res) => {
  try {
    await ClassroomTeacherModel.unassign(req.params.id, req.params.userId);
    res.json({ message: 'Responsable removido del salón' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

/** "Mi salón": lo usan cuidadores/enfermería para ver a qué salón(es) están asignados */
export const myClassrooms = async (req, res) => {
  try {
    const classrooms = await ClassroomTeacherModel.activeForUser(req.user.id);
    res.json({ classrooms });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};