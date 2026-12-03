import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { listSupplyTypes } from '../controllers/supplyController.js';

const router = Router();
router.get('/', verifyToken, requireRole('admin','enfermeria','cuidador'), listSupplyTypes);
export default router;