import { Router } from 'express';
import {
    register,
    login,
    logout,
    getMe
} from '../controllers/userController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const userRouter = Router();

userRouter.post('/register', register);
userRouter.post('/login', login);
userRouter.post('/logout', logout);
userRouter.get('/me', verifyToken, getMe);

export default userRouter;