import type { Request, Response } from 'express';
import {
  changePasswordSchema,
  googleLoginSchema,
  googleRegisterSchema,
  loginSchema,
  registerSchema,
} from '../schemas/auth.schema.js';
import { authService } from '../services/auth.service.js';
import { HttpError } from '../lib/http-error.js';

export const login = async (req: Request, res: Response) => {
  const { username, password } = loginSchema.parse(req.body);
  res.json(await authService.login(username, password));
};

export const changePassword = async (req: Request, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, 'Se requiere autenticación');
  }

  const data = changePasswordSchema.parse(req.body);
  await authService.changePassword(req.auth.userId, data);
  res.status(204).send();
};

export const loginWithGoogle = async (req: Request, res: Response) => {
  const { credential } = googleLoginSchema.parse(req.body);
  const result = await authService.loginWithGoogle(credential);

  if ('registrationRequired' in result) {
    res.status(409).json({
      code: 'GOOGLE_REGISTRATION_REQUIRED',
      error: 'Completá tus datos para crear tu cuenta de paciente',
      profile: result.profile,
    });
    return;
  }

  res.json(result);
};

export const register = async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);
  res.status(201).json(await authService.register(data));
};

export const registerWithGoogle = async (req: Request, res: Response) => {
  const data = googleRegisterSchema.parse(req.body);
  res.status(201).json(await authService.registerWithGoogle(data));
};
