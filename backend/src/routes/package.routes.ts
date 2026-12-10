import { Router } from 'express';
import {
  createPackage,
  deletePackage,
  getPackage,
  listPackages,
  updatePackage,
} from '../controllers/package.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const packageRouter = Router();

packageRouter.use(authenticateToken);

packageRouter.get('/', requirePermission(permissionCodes.packages.read), listPackages);
packageRouter.get('/:id', requirePermission(permissionCodes.packages.read), getPackage);
packageRouter.post('/', requirePermission(permissionCodes.packages.create), createPackage);
packageRouter.put('/:id', requirePermission(permissionCodes.packages.update), updatePackage);
packageRouter.delete('/:id', requirePermission(permissionCodes.packages.delete), deletePackage);
