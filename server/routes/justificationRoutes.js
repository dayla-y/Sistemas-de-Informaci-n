import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  createJustification,
  listChildJustifications,
  remainingJustifications,
  listJustifications,
  approveJustification,
  rejectJustification,
} from '../controllers/justificationController.js';

// Montado en /api/children/:childId/justifications (mergeParams)
export const childJustificationRouter = Router({ mergeParams: true });

childJustificationRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildJustifications);
childJustificationRouter.get('/remaining', verifyToken,
  requireRole('admin','enfermeria','cuidador'), remainingJustifications);
childJustificationRouter.post('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), createJustification);


// Montado en /api/justifications
const justificationRouter = Router();

justificationRouter.get('/', verifyToken,
  requireRole('admin','enfermeria'), listJustifications);
justificationRouter.put('/:id/approve', verifyToken,
  requireRole('admin'), approveJustification);
justificationRouter.put('/:id/reject', verifyToken,
  requireRole('admin'), rejectJustification);

export default justificationRouter;