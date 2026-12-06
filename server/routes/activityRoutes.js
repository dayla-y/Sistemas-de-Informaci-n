import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  listActivityTypes,
  createActivity,
  listClassroomActivities,
  listActivities,
  getActivity,
  updateActivityStatus,
  registerParticipation,
  listActivityParticipation,
  listChildActivities,
} from '../controllers/activityController.js';

// Montado en /api/classrooms/:id/activities (mergeParams)
export const classroomActivityRouter = Router({ mergeParams: true });

classroomActivityRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listClassroomActivities);
classroomActivityRouter.post('/', verifyToken,
  requireRole('admin','cuidador'), createActivity);


// Montado en /api/children/:childId/activities (mergeParams)
export const childActivityRouter = Router({ mergeParams: true });

childActivityRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildActivities);


// Montado en /api/activities
const activityRouter = Router();

activityRouter.get('/types', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listActivityTypes);
activityRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listActivities);
activityRouter.get('/:id', verifyToken,
  requireRole('admin','enfermeria','cuidador'), getActivity);

// Admin y Cuidador pueden cambiar estado y registrar participación
activityRouter.put('/:id/status', verifyToken,
  requireRole('admin','cuidador'), updateActivityStatus);
activityRouter.post('/:id/participation', verifyToken,
  requireRole('admin','cuidador'), registerParticipation);
activityRouter.get('/:id/participation', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listActivityParticipation);

export default activityRouter;