import type { Request } from 'express';
import { HttpError } from './http-error.js';

export const authenticatedPatientId = (auth: Request['auth']) => {
  if (auth?.personType !== 'patient') {
    return null;
  }

  if (auth.personId === null) {
    throw new HttpError(403, 'La cuenta no tiene un perfil de paciente');
  }

  return auth.personId;
};
