import type { Request, Response } from 'express';
import { requireProfessionalId } from '../lib/professional-access.js';
import {
  availabilityIdSchema,
  availabilitySearchSchema,
  createAvailabilitySchema,
} from '../schemas/professional-availability.schema.js';
import { professionalAvailabilityService } from '../services/professional-availability.service.js';

export const listOwnAvailability = async (req: Request, res: Response) => {
  const professionalId = requireProfessionalId(req.auth);
  const { from, to } = availabilitySearchSchema.parse(req.query);
  res.json(await professionalAvailabilityService.findMine(professionalId, from, to));
};

export const createAvailability = async (req: Request, res: Response) => {
  const professionalId = requireProfessionalId(req.auth);
  const data = createAvailabilitySchema.parse(req.body);
  res.status(201).json(await professionalAvailabilityService.create(professionalId, data));
};

export const deleteAvailability = async (req: Request, res: Response) => {
  const professionalId = requireProfessionalId(req.auth);
  const { id } = availabilityIdSchema.parse(req.params);
  await professionalAvailabilityService.delete(professionalId, id);
  res.status(204).send();
};
