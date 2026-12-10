import { Router } from 'express';
import { getPermission, listPermissions } from '../controllers/permission.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const permissionRouter = Router();

permissionRouter.use(authenticateToken);

permissionRouter.get('/', requirePermission(permissionCodes.permissions.read), listPermissions);
permissionRouter.get('/:id', requirePermission(permissionCodes.permissions.read), getPermission);
