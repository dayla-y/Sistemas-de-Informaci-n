import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { listAgeCategories } from '../controllers/ageCategoryController.js';

const ageCategoryRouter = Router();

ageCategoryRouter.get('/', verifyToken, requireRole('admin','enfermeria','cuidador'), listAgeCategories);

export default ageCategoryRouter;