import { Router } from 'express';
import {
  changePassword,
  login,
  loginWithGoogle,
  register,
  registerWithGoogle,
} from '../controllers/auth.controller.js';
import { authenticateToken } from '../middlewares/authorization.middleware.js';

export const authRouter = Router();

authRouter.post('/login', login);
authRouter.post('/change-password', authenticateToken, changePassword);
authRouter.post('/google', loginWithGoogle);
authRouter.post('/register', register);
authRouter.post('/google/register', registerWithGoogle);
