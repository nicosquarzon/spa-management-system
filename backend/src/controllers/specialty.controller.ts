import type { Request, Response } from 'express';
import {
  createSpecialtySchema,
  specialtyIdSchema,
  updateSpecialtySchema,
} from '../schemas/specialty.schema.js';
import { specialtyService } from '../services/specialty.service.js';

export const listSpecialties = async (_req: Request, res: Response) => {
  res.json(await specialtyService.findAll());
};

export const getSpecialty = async (req: Request, res: Response) => {
  const { id } = specialtyIdSchema.parse(req.params);
  res.json(await specialtyService.findById(id));
};

export const createSpecialty = async (req: Request, res: Response) => {
  const data = createSpecialtySchema.parse(req.body);
  res.status(201).json(await specialtyService.create(data));
};

export const updateSpecialty = async (req: Request, res: Response) => {
  const { id } = specialtyIdSchema.parse(req.params);
  const data = updateSpecialtySchema.parse(req.body);
  res.json(await specialtyService.update(id, data));
};

export const deleteSpecialty = async (req: Request, res: Response) => {
  const { id } = specialtyIdSchema.parse(req.params);
  await specialtyService.delete(id);
  res.status(204).send();
};
