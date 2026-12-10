import type { Request, Response } from 'express';
import {
  createPackageSchema,
  packageIdSchema,
  updatePackageSchema,
} from '../schemas/package.schema.js';
import { packageService } from '../services/package.service.js';

export const listPackages = async (_req: Request, res: Response) => {
  res.json(await packageService.findAll());
};

export const getPackage = async (req: Request, res: Response) => {
  const { id } = packageIdSchema.parse(req.params);
  res.json(await packageService.findById(id));
};

export const createPackage = async (req: Request, res: Response) => {
  const data = createPackageSchema.parse(req.body);
  res.status(201).json(await packageService.create(data));
};

export const updatePackage = async (req: Request, res: Response) => {
  const { id } = packageIdSchema.parse(req.params);
  const data = updatePackageSchema.parse(req.body);
  res.json(await packageService.update(id, data));
};

export const deletePackage = async (req: Request, res: Response) => {
  const { id } = packageIdSchema.parse(req.params);
  await packageService.delete(id);
  res.status(204).send();
};
