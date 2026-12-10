import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';
import { verifyAccessToken } from '../lib/jwt.js';
import { authRepository } from '../repositories/auth.repository.js';

export const authenticateToken: RequestHandler = async (req, _res, next) => {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    throw new HttpError(401, 'Se requiere un token Bearer válido');
  }

  const userId = verifyAccessToken(match[1]);
  const user = await authRepository.findSessionUser(userId);

  if (!user || !user.active || !user.group.active) {
    throw new HttpError(401, 'La sesión ya no es válida');
  }

  req.auth = { userId };
  next();
};

export const requirePermission = (permissionName: string): RequestHandler => async (
  req,
  _res,
  next,
) => {
  if (!req.auth) {
    throw new HttpError(401, 'Se requiere autenticación');
  }

  const permission = await authRepository.hasPermission(req.auth.userId, permissionName);

  if (!permission) {
    throw new HttpError(403, 'No tienes permiso para realizar esta operación');
  }

  next();
};
