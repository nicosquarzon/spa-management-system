import type { Request, Response } from 'express';
import {
  createPatientSchema,
  personIdSchema,
  updatePatientSchema,
} from '../schemas/person.schema.js';
import { HttpError } from '../lib/http-error.js';
import { authenticatedPatientId } from '../lib/patient-access.js';
import { personService } from '../services/person.service.js';

const ownPatientId = (req: Request) => authenticatedPatientId(req.auth);
const isAdministrator = (req: Request) => /admin|administrador/i.test(req.auth?.groupName ?? '');

const requireOwnPatient = (req: Request, personId: number) => {
  const patientId = ownPatientId(req);

  if (patientId !== null && patientId !== personId) {
    throw new HttpError(404, 'Paciente no encontrado');
  }
};

export const listPatients = async (req: Request, res: Response) => {
  const patientId = ownPatientId(req);

  if (patientId !== null) {
    res.json([await personService.findById(patientId, 'patient', isAdministrator(req))]);
    return;
  }

  res.json(await personService.findAll('patient', isAdministrator(req)));
};

export const getPatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  requireOwnPatient(req, id);
  res.json(await personService.findById(id, 'patient', isAdministrator(req)));
};

export const createPatient = async (req: Request, res: Response) => {
  if (ownPatientId(req) !== null) {
    throw new HttpError(403, 'No puedes crear perfiles de paciente desde esta cuenta');
  }

  const data = createPatientSchema.parse(req.body);
  res.status(201).json(await personService.create('patient', data));
};

export const updatePatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  requireOwnPatient(req, id);
  const data = updatePatientSchema.parse(req.body);
  res.json(await personService.update(id, 'patient', data, isAdministrator(req)));
};

export const deletePatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  requireOwnPatient(req, id);

  if (ownPatientId(req) !== null) {
    throw new HttpError(403, 'No puedes eliminar tu perfil desde esta cuenta');
  }

  await personService.delete(id, 'patient');
  res.status(204).send();
};
