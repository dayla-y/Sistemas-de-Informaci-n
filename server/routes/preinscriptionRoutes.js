import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  createPreinscription, listPreinscriptions,
  approvePreinscription, rejectPreinscription, completeBirth 
} from '../controllers/preinscriptionController.js';

const preRouter = Router();

preRouter.post(
  '/',
  verifyToken,
  requireRole('admin', 'enfermeria', 'usuario_normal'),
  createPreinscription
);
preRouter.put('/:id/complete-birth', verifyToken, requireRole('admin'), completeBirth);

// Sólo admin
preRouter.get('/', verifyToken, requireRole('admin'), listPreinscriptions);
preRouter.put('/:id/approve', verifyToken, requireRole('admin'), approvePreinscription);
preRouter.put('/:id/reject', verifyToken, requireRole('admin'), rejectPreinscription);



export default preRouter;