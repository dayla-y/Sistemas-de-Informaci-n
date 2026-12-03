import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  listClassrooms, createClassroom, updateClassroom, listClassroomStudents,
} from '../controllers/classroomController.js';
import {
  listAssignments, listClassroomTeachers, assignTeacher,
  changeTeacherRole, unassignTeacher, myClassrooms,
} from '../controllers/classroomTeacherController.js';
import {
  assignStudent, unassignStudent, listChildrenWithClassroom,
} from '../controllers/classroomStudentController.js';
import attendanceRoutes from './attendanceRoutes.js';
import { classroomActivityRouter } from './activityRoutes.js';
import {
  listClassroomAttendance,
} from '../controllers/attendanceController.js';
import { classroomFeedingRouter } from './feedingRoutes.js';
import { classroomMedicationRouter } from './medicationFollowupRoutes.js';
import { classroomMedicationsTodayRouter } from './unifiedMedicationRoutes.js';

const router = Router();

// === Salones ===
router.get('/',  verifyToken, requireRole('admin','enfermeria','cuidador'), listClassrooms);
router.post('/', verifyToken, requireRole('admin'), createClassroom);
router.put('/:id', verifyToken, requireRole('admin'), updateClassroom);
router.get('/:id/students',
  verifyToken, requireRole('admin','enfermeria','cuidador'), listClassroomStudents);

// === Mi salón (para cuidadores/enfermería) ===
router.get('/mine',
  verifyToken, requireRole('admin','enfermeria','cuidador'), myClassrooms);

// === Responsables de salón ===
// Listado global
router.get('/teachers/assignments',
  verifyToken, requireRole('admin'), listAssignments);
// Listado por salón
router.get('/:id/teachers',
  verifyToken, requireRole('admin','enfermeria','cuidador'), listClassroomTeachers);
// Asignar
router.post('/:id/teachers',
  verifyToken, requireRole('admin'), assignTeacher);
router.put('/:id/teachers/:userId/role',
  verifyToken, requireRole('admin'), changeTeacherRole);
// Desasignar
router.delete('/:id/teachers/:userId',
  verifyToken, requireRole('admin'), unassignTeacher);

// === Menores ===
router.get('/children/assignment',
  verifyToken, requireRole('admin'), listChildrenWithClassroom);
router.post('/:id/students',
  verifyToken, requireRole('admin'), assignStudent);
router.delete('/:id/students/:childId',
  verifyToken, requireRole('admin'), unassignStudent);

router.get('/:id/attendance',
  verifyToken, requireRole('admin','enfermeria','cuidador'),
  listClassroomAttendance);

// Y las actividades del salón:
router.use('/:id/activities', classroomActivityRouter);
router.use('/:id', classroomFeedingRouter);


router.use('/:id/medications', classroomMedicationRouter);

router.use('/:id/medications', classroomMedicationsTodayRouter);

export default router;