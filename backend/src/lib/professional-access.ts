import type { Request } from 'express';
import { HttpError } from './http-error.js';

export const authenticatedProfessionalId = (auth: Request['auth']) => {
  if (auth?.personType !== 'professional') {
    if (
      auth?.personType === null &&
      !/(admin|administrador)/i.test(auth.groupName)
    ) {
      throw new HttpError(403, 'La cuenta no tiene un perfil profesional válido');
    }

    return null;
  }

  if (auth.personId === null) {
    throw new HttpError(403, 'La cuenta no tiene un perfil profesional');
  }

  return auth.personId;
};

export const requireProfessionalId = (auth: Request['auth']) => {
  const professionalId = authenticatedProfessionalId(auth);

  if (professionalId === null) {
    throw new HttpError(403, 'Esta función es exclusiva para profesionales');
  }

  return professionalId;
};
