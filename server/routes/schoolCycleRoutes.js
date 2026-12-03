import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { listCycles, createCycle } from '../controllers/schoolCycleController.js';

const router = Router();
router.get('/',  verifyToken, requireRole('admin','enfermeria','cuidador'), listCycles);
router.post('/', verifyToken, requireRole('admin'), createCycle);
export default router;