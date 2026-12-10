import { Router } from 'express';
import {
  login,
  loginWithGoogle,
  register,
  registerWithGoogle,
} from '../controllers/auth.controller.js';

export const authRouter = Router();

authRouter.post('/login', login);
authRouter.post('/google', loginWithGoogle);
authRouter.post('/register', register);
authRouter.post('/google/register', registerWithGoogle);
