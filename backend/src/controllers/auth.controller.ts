import type { Request, Response } from 'express';
import { loginSchema } from '../schemas/auth.schema.js';
import { authService } from '../services/auth.service.js';

export const login = async (req: Request, res: Response) => {
  const { username, password } = loginSchema.parse(req.body);
  res.json(await authService.login(username, password));
};
