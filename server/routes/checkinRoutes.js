import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { createCheckin, listCheckins, checkout } from '../controllers/checkinController.js';

const router = Router({ mergeParams: true });

router.get('/',     verifyToken, requireRole('admin','enfermeria','cuidador'), listCheckins);
router.post('/',    verifyToken, requireRole('admin','enfermeria'), createCheckin);
router.post('/:childId/checkouts/authorize', verifyToken, requireRole('admin', 'enfermeria', 'cuidador'), checkout);

export default router;