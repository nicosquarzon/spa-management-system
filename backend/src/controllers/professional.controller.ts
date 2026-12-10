import type { Request, Response } from 'express';
import {
  createProfessionalSchema,
  personIdSchema,
  updateProfessionalSchema,
} from '../schemas/person.schema.js';
import { personService } from '../services/person.service.js';
import { requireProfessionalId } from '../lib/professional-access.js';

export const listProfessionals = async (_req: Request, res: Response) => {
  res.json(await personService.findAll('professional'));
};

export const getProfessional = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  res.json(await personService.findById(id, 'professional'));
};

export const getMyProfessionalProfile = async (req: Request, res: Response) => {
  const professionalId = requireProfessionalId(req.auth);
  res.json(await personService.findById(professionalId, 'professional'));
};

export const createProfessional = async (req: Request, res: Response) => {
  const data = createProfessionalSchema.parse(req.body);
  res.status(201).json(await personService.create('professional', data));
};

export const updateProfessional = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  const data = updateProfessionalSchema.parse(req.body);
  res.json(await personService.update(id, 'professional', data));
};

export const deleteProfessional = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  await personService.delete(id, 'professional');
  res.status(204).send();
};
