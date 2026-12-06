import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  listSchedules,
  listChildSchedules,
  registerMeal,
  listClassroomMeals,
  listChildMeals,
  listRestrictions,
  createRestriction,
  deactivateRestriction,
  listInventory,
  setInventory,
  lowStockAlerts,
  getClassroomSchedules,
} from '../controllers/feedingController.js';

// Montado en /api/children/:childId/feeding (mergeParams)
export const childFeedingRouter = Router({ mergeParams: true });

childFeedingRouter.get('/schedules', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildSchedules);
childFeedingRouter.get('/records', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildMeals);
childFeedingRouter.post('/records', verifyToken,
  requireRole('admin','enfermeria','cuidador'), registerMeal);

childFeedingRouter.get('/restrictions', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listRestrictions);
childFeedingRouter.post('/restrictions', verifyToken,
  requireRole('admin','enfermeria'), createRestriction);
childFeedingRouter.delete('/restrictions/:id', verifyToken,
  requireRole('admin','enfermeria'), deactivateRestriction);


// Montado en /api/classrooms/:id/feeding y /inventory (mergeParams)
export const classroomFeedingRouter = Router({ mergeParams: true });

classroomFeedingRouter.get('/feeding', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listClassroomMeals);
  classroomFeedingRouter.get('/feeding/schedules', verifyToken, requireRole('admin','enfermeria','cuidador'), getClassroomSchedules);
classroomFeedingRouter.get('/inventory', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listInventory);
classroomFeedingRouter.put('/inventory', verifyToken,
  requireRole('admin','cuidador'), setInventory);
classroomFeedingRouter.get('/inventory/alerts', verifyToken,
  requireRole('admin','enfermeria','cuidador'), lowStockAlerts);


// Montado en /api/feeding
const feedingRouter = Router();
feedingRouter.get('/schedules', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listSchedules);

export default feedingRouter;