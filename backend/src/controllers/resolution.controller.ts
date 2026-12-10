import type { Request, Response } from 'express';
import {
  createResolutionSchema,
  resolutionIdSchema,
  updateResolutionSchema,
} from '../schemas/resolution.schema.js';
import { resolutionService } from '../services/resolution.service.js';

export const listResolutions = async (_req: Request, res: Response) => {
  res.json(await resolutionService.findAll());
};

export const getResolution = async (req: Request, res: Response) => {
  const { id } = resolutionIdSchema.parse(req.params);
  res.json(await resolutionService.findById(id));
};

export const createResolution = async (req: Request, res: Response) => {
  const data = createResolutionSchema.parse(req.body);
  res.status(201).json(await resolutionService.create(data));
};

export const updateResolution = async (req: Request, res: Response) => {
  const { id } = resolutionIdSchema.parse(req.params);
  const data = updateResolutionSchema.parse(req.body);
  res.json(await resolutionService.update(id, data));
};

export const deleteResolution = async (req: Request, res: Response) => {
  const { id } = resolutionIdSchema.parse(req.params);
  await resolutionService.delete(id);
  res.status(204).send();
};
