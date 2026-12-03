import { Router } from 'express';
import {
    register,
    login,
    logout,
    getMe,
    updateProfile,
    changePassword,
    listUsers,
    updateUserRole,
} from '../controllers/userController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const userRouter = Router();

userRouter.post('/register', register);
userRouter.post('/login', login);
userRouter.post('/logout', logout);
userRouter.get('/me', verifyToken, getMe);
userRouter.put('/me', verifyToken, updateProfile);
userRouter.put('/me/password', verifyToken, changePassword);

userRouter.get('/', verifyToken, requireRole('admin'), listUsers);
userRouter.put('/:id/role', verifyToken, requireRole('admin'), updateUserRole);

export default userRouter;