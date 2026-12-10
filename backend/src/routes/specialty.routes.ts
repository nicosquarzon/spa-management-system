import { Router } from 'express';
import {
  createSpecialty,
  deleteSpecialty,
  getSpecialty,
  listSpecialties,
  updateSpecialty,
} from '../controllers/specialty.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const specialtyRouter = Router();

specialtyRouter.use(authenticateToken);

specialtyRouter.get('/', requirePermission(permissionCodes.specialties.read), listSpecialties);
specialtyRouter.get('/:id', requirePermission(permissionCodes.specialties.read), getSpecialty);
specialtyRouter.post('/', requirePermission(permissionCodes.specialties.create), createSpecialty);
specialtyRouter.put('/:id', requirePermission(permissionCodes.specialties.update), updateSpecialty);
specialtyRouter.delete('/:id', requirePermission(permissionCodes.specialties.delete), deleteSpecialty);
