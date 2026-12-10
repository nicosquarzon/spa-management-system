import type { Request, Response } from 'express';
import { permissionIdSchema } from '../schemas/permission.schema.js';
import { permissionService } from '../services/permission.service.js';

export const listPermissions = async (_req: Request, res: Response) => {
  res.json(await permissionService.findAll());
};

export const getPermission = async (req: Request, res: Response) => {
  const { id } = permissionIdSchema.parse(req.params);
  res.json(await permissionService.findById(id));
};
