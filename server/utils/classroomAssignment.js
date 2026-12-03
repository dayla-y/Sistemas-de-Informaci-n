import { ClassroomModel } from '../models/classroom.js';
import { AgeCategoryModel } from '../models/ageCategory.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';
import { childMatchesClassroom } from './age.js';

/**
 * Valida si un niño puede entrar a un salón.
 * Devuelve { ok: true } o { ok: false, reason, status }.
 * No lanza; el controlador decide qué status HTTP devolver.
 */
export async function validateChildForClassroom(child, classroom) {
  if (!classroom) return { ok: false, reason: 'Salón no encontrado', status: 404 };
  if (!classroom.is_active) return { ok: false, reason: 'El salón está inactivo', status: 409 };
  if (child.status === 'baja') return { ok: false, reason: 'El menor está dado de baja', status: 409 };

  const allCats = await AgeCategoryModel.listAll();
  const byCode = new Map(allCats.map(c => [c.code, c]));

  const match = childMatchesClassroom(child, classroom, byCode);
  if (!match.ok) return { ok: false, reason: match.reason, status: 409 };

  const enrolled = await ClassroomModel.countEnrolled(classroom.id);
  if (enrolled >= classroom.capacity) {
    return {
      ok: false,
      reason: `El salón está lleno (${enrolled}/${classroom.capacity})`,
      status: 409,
    };
  }

  const current = await ClassroomStudentModel.activeForChild(child.id);
  if (current && current.classroom_id === classroom.id) {
    return { ok: false, reason: 'El menor ya está en este salón', status: 409 };
  }

  return { ok: true, match, current };
}