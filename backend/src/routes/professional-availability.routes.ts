import { Router } from 'express';
import {
  createAvailability,
  deleteAvailability,
  listOwnAvailability,
} from '../controllers/professional-availability.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const professionalAvailabilityRouter = Router();

professionalAvailabilityRouter.use(authenticateToken);
professionalAvailabilityRouter.get(
  '/mine',
  requirePermission(permissionCodes.appointments.read),
  listOwnAvailability,
);
professionalAvailabilityRouter.post(
  '/',
  requirePermission(permissionCodes.appointments.create),
  createAvailability,
);
professionalAvailabilityRouter.delete(
  '/:id',
  requirePermission(permissionCodes.appointments.delete),
  deleteAvailability,
);
