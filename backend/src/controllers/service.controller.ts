import type { Request, Response } from 'express';
import {
  createServiceSchema,
  serviceIdSchema,
  updateServiceSchema,
} from '../schemas/service.schema.js';
import { serviceService } from '../services/service.service.js';

export const listServices = async (_req: Request, res: Response) => {
  res.json(await serviceService.findAll());
};

export const getService = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  res.json(await serviceService.findById(id));
};

export const createService = async (req: Request, res: Response) => {
  const data = createServiceSchema.parse(req.body);
  res.status(201).json(await serviceService.create(data));
};

export const updateService = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  const data = updateServiceSchema.parse(req.body);
  res.json(await serviceService.update(id, data));
};

export const deleteService = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  await serviceService.delete(id);
  res.status(204).send();
};
