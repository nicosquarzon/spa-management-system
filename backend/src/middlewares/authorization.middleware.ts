import type { RequestHandler } from 'express';
import { patientPermissionAllowlist } from '../constants/permissions.js';
import { HttpError } from '../lib/http-error.js';
import { verifyAccessToken } from '../lib/jwt.js';
import { authRepository } from '../repositories/auth.repository.js';

const patientPermissions = new Set<string>(patientPermissionAllowlist);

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

  if (user.group.name === 'Patient' && user.person?.person_type !== 'patient') {
    throw new HttpError(401, 'La sesión de paciente no está vinculada a un perfil válido');
  }

  req.auth = {
    userId,
    groupName: user.group.name,
    personId: user.person?.person_id ?? null,
    personType: user.person?.person_type ?? null,
  };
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

  if (
    req.auth.personType === 'patient' &&
    !patientPermissions.has(permissionName)
  ) {
    throw new HttpError(403, 'No tienes permiso para realizar esta operación');
  }

  const permission = await authRepository.hasPermission(req.auth.userId, permissionName);

  if (!permission) {
    throw new HttpError(403, 'No tienes permiso para realizar esta operación');
  }

  next();
};
