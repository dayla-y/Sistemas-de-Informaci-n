import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  createChangeRequest, listChangeRequests,
  approveChangeRequest, rejectChangeRequest,
} from '../controllers/classroomChangeRequestController.js';

const router = Router();

// Quien puede solicitar: admin, enfermeria, cuidador (responsables)
router.post('/',
  verifyToken, requireRole('admin','enfermeria','cuidador'),
  createChangeRequest);

// Quien puede ver: admin, enfermeria, cuidador
router.get('/',
  verifyToken, requireRole('admin','enfermeria','cuidador'),
  listChangeRequests);

// Solo admin aprueba/rechaza
router.put('/:id/approve', verifyToken, requireRole('admin'), approveChangeRequest);
router.put('/:id/reject',  verifyToken, requireRole('admin'), rejectChangeRequest);

export default router;