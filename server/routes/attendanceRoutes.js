import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  upsertAttendance,
  listChildAttendance,
  listClassroomAttendance,
  reportAttendanceToAuthority,
  listUnnotifiedAbsences,
} from '../controllers/attendanceController.js';

// Montado en /api/children/:childId/attendance (mergeParams)
export const childAttendanceRouter = Router({ mergeParams: true });

childAttendanceRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildAttendance);
childAttendanceRouter.post('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), upsertAttendance);


// Montado en /api/attendance
const attendanceRouter = Router();

// Asistencia por salón y fecha (lo usa el cuidador para pasar lista)
attendanceRouter.get('/classroom/:id', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listClassroomAttendance);

// Reporte a autoridad (solo admin lo confirma)
attendanceRouter.put('/:id/report-authority', verifyToken,
  requireRole('admin'), reportAttendanceToAuthority);

// Inasistencias sin aviso pendientes de reportar
attendanceRouter.get('/unnotified', verifyToken,
  requireRole('admin','enfermeria'), listUnnotifiedAbsences);

export default attendanceRouter;