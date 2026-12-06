import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { 
  validatePickup, 
  authorizeCheckout, 
  listRestrainingOrders, 
  createRestrainingOrder, 
  deactivateRestrainingOrder, 
  listPickupAttempts 
} from '../controllers/pickupController.js';

const childPickupRouter = Router({ mergeParams: true });

// Validación
childPickupRouter.post('/pickup/validate', 
  verifyToken, requireRole('admin','enfermeria','cuidador'), validatePickup);

// Checkout
childPickupRouter.post('/checkouts/authorize', 
  verifyToken, requireRole('admin','enfermeria','cuidador'), authorizeCheckout);

// Restricciones
childPickupRouter.get('/restraining-orders', 
  verifyToken, requireRole('admin','enfermeria','cuidador'), listRestrainingOrders);
childPickupRouter.post('/restraining-orders', 
  verifyToken, requireRole('admin'), createRestrainingOrder);
childPickupRouter.delete('/restraining-orders/:id', 
  verifyToken, requireRole('admin'), deactivateRestrainingOrder);

// Intentos
childPickupRouter.get('/pickup/attempts', 
  verifyToken, requireRole('admin','enfermeria'), listPickupAttempts);

export { childPickupRouter };