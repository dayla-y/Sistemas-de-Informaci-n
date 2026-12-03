import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  getChildMedicationsToday,
  getClassroomMedicationsToday,
  registerUnifiedMedication,
} from '../controllers/unifiedMedicationController.js';

// Montado en /api/children/:childId/medications
export const childMedicationsTodayRouter = Router({ mergeParams: true });
childMedicationsTodayRouter.get('/today', verifyToken,
  requireRole('admin','enfermeria','cuidador'), getChildMedicationsToday);
childMedicationsTodayRouter.post('/today/register', verifyToken,
  requireRole('admin','enfermeria','cuidador'), registerUnifiedMedication);

// Montado en /api/classrooms/:id/medications
export const classroomMedicationsTodayRouter = Router({ mergeParams: true });
classroomMedicationsTodayRouter.get('/today', verifyToken,
  requireRole('admin','enfermeria','cuidador'), getClassroomMedicationsToday);