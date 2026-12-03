import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { listPayments, pay, unpay } from '../controllers/paymentController.js';

const router = Router({ mergeParams: true });

router.get('/',        verifyToken, requireRole('admin','enfermeria'), listPayments);
router.put('/:id/pay', verifyToken, requireRole('admin'), pay);
router.put('/:id/unpay', verifyToken, requireRole('admin'), unpay);

export default router;