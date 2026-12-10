import { Router } from 'express';
import {
  createProfessional,
  deleteProfessional,
  getMyProfessionalProfile,
  getProfessional,
  listProfessionals,
  updateProfessional,
} from '../controllers/professional.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const professionalRouter = Router();

professionalRouter.use(authenticateToken);

professionalRouter.get(
  '/me',
  requirePermission(permissionCodes.professionals.read),
  getMyProfessionalProfile,
);
professionalRouter.get('/', requirePermission(permissionCodes.professionals.read), listProfessionals);
professionalRouter.get('/:id', requirePermission(permissionCodes.professionals.read), getProfessional);
professionalRouter.post(
  '/',
  requirePermission(permissionCodes.professionals.create),
  createProfessional,
);
professionalRouter.put(
  '/:id',
  requirePermission(permissionCodes.professionals.update),
  updateProfessional,
);
professionalRouter.delete(
  '/:id',
  requirePermission(permissionCodes.professionals.delete),
  deleteProfessional,
);
