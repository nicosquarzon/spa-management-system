import type { Request, Response } from 'express';
import { permissionGroupIdSchema } from '../schemas/permission.schema.js';
import { permissionGroupService } from '../services/permission-group.service.js';

export const listPermissionGroups = async (_req: Request, res: Response) => {
  res.json(await permissionGroupService.findAll());
};

export const getPermissionGroup = async (req: Request, res: Response) => {
  const { id } = permissionGroupIdSchema.parse(req.params);
  res.json(await permissionGroupService.findById(id));
};
