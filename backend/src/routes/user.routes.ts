import { Router } from 'express';
import {
  createUser,
  deleteUser,
  getUser,
  listUsers,
  updateUser,
} from '../controllers/user.controller.js';
import { permissionCodes } from '../constants/permissions.js';
import { authenticateToken, requirePermission } from '../middlewares/authorization.middleware.js';

export const userRouter = Router();

userRouter.use(authenticateToken);

userRouter.get('/', requirePermission(permissionCodes.users.read), listUsers);
userRouter.get('/:id', requirePermission(permissionCodes.users.read), getUser);
userRouter.post('/', requirePermission(permissionCodes.users.create), createUser);
userRouter.put('/:id', requirePermission(permissionCodes.users.update), updateUser);
userRouter.delete('/:id', requirePermission(permissionCodes.users.delete), deleteUser);
