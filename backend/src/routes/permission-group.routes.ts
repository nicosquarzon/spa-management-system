import { Router } from 'express';
import {
  getPermissionGroup,
  listPermissionGroups,
} from '../controllers/permission-group.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const permissionGroupRouter = Router();

permissionGroupRouter.use(authenticateToken);

permissionGroupRouter.get(
  '/',
  requirePermission(permissionCodes.permissionGroups.read),
  listPermissionGroups,
);
permissionGroupRouter.get(
  '/:id',
  requirePermission(permissionCodes.permissionGroups.read),
  getPermissionGroup,
);
