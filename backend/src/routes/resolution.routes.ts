import { Router } from 'express';
import {
  createResolution,
  deleteResolution,
  getResolution,
  listResolutions,
  updateResolution,
} from '../controllers/resolution.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const resolutionRouter = Router();

resolutionRouter.use(authenticateToken);

resolutionRouter.get('/', requirePermission(permissionCodes.resolutions.read), listResolutions);
resolutionRouter.get('/:id', requirePermission(permissionCodes.resolutions.read), getResolution);
resolutionRouter.post('/', requirePermission(permissionCodes.resolutions.create), createResolution);
resolutionRouter.put('/:id', requirePermission(permissionCodes.resolutions.update), updateResolution);
resolutionRouter.delete('/:id', requirePermission(permissionCodes.resolutions.delete), deleteResolution);
