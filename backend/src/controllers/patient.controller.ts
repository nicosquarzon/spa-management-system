import type { Request, Response } from 'express';
import {
  createPatientSchema,
  personIdSchema,
  updatePatientSchema,
} from '../schemas/person.schema.js';
import { HttpError } from '../lib/http-error.js';
import { personService } from '../services/person.service.js';

const ownPatientId = (req: Request) => {
  if (req.auth?.groupName !== 'Patient') {
    return null;
  }

  if (req.auth.personType !== 'patient' || req.auth.personId === null) {
    throw new HttpError(403, 'La cuenta no tiene un perfil de paciente');
  }

  return req.auth.personId;
};

const requireOwnPatient = (req: Request, personId: number) => {
  const patientId = ownPatientId(req);

  if (patientId !== null && patientId !== personId) {
    throw new HttpError(404, 'Paciente no encontrado');
  }
};

export const listPatients = async (req: Request, res: Response) => {
  const patientId = ownPatientId(req);

  if (patientId !== null) {
    res.json([await personService.findById(patientId, 'patient')]);
    return;
  }

  res.json(await personService.findAll('patient'));
};

export const getPatient = async (req: Request, res: Response) => {
  const { id } = personIdSchema.parse(req.params);
  requireOwnPatient(req, id);
  res.json(await personService.findById(id, 'patient'));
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
  res.json(await personService.update(id, 'patient', data));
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
