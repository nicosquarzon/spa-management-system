import type { Request, Response } from 'express';
import {
  createPatientSchema,
  personIdSchema,
  updatePatientSchema,
} from '../schemas/person.schema.js';
import { personService } from '../services/person.service.js';

export const listPatients = async (_req: Request, res: Response) => {
  res.json(await personService.findAll('patient'));
};

export const getPatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  res.json(await personService.findById(id, 'patient'));
};

export const createPatient = async (req: Request, res: Response) => {
  const data = createPatientSchema.parse(req.body);
  res.status(201).json(await personService.create('patient', data));
};

export const updatePatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  const data = updatePatientSchema.parse(req.body);
  res.json(await personService.update(id, 'patient', data));
};

export const deletePatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  await personService.delete(id, 'patient');
  res.status(204).send();
};
