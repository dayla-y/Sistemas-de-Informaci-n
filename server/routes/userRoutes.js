import { Router } from 'express';
import {
    register,
    login,
    logout,
    getMe,
    updateProfile,
    changePassword,
} from '../controllers/userController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const userRouter = Router();

userRouter.post('/register', register);
userRouter.post('/login', login);
userRouter.post('/logout', logout);
userRouter.get('/me', verifyToken, getMe);
userRouter.put('/me', verifyToken, updateProfile);
userRouter.put('/me/password', verifyToken, changePassword);

export default userRouter;