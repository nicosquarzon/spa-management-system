import { Router } from 'express';
import {
  createService,
  assignServiceToSelf,
  deleteService,
  getService,
  listServiceProfessionals,
  listServices,
  unassignServiceFromSelf,
  updateService,
} from '../controllers/service.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const serviceRouter = Router();

serviceRouter.use(authenticateToken);

serviceRouter.get('/', requirePermission(permissionCodes.services.read), listServices);
serviceRouter.get(
  '/:id/professionals',
  requirePermission(permissionCodes.services.read),
  listServiceProfessionals,
);
serviceRouter.post(
  '/:id/assignments/me',
  requirePermission(permissionCodes.services.update),
  assignServiceToSelf,
);
serviceRouter.delete(
  '/:id/assignments/me',
  requirePermission(permissionCodes.services.update),
  unassignServiceFromSelf,
);
serviceRouter.get('/:id', requirePermission(permissionCodes.services.read), getService);
serviceRouter.post('/', requirePermission(permissionCodes.services.create), createService);
serviceRouter.put('/:id', requirePermission(permissionCodes.services.update), updateService);
serviceRouter.delete('/:id', requirePermission(permissionCodes.services.delete), deleteService);
