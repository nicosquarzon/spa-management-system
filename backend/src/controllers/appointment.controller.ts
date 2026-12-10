import type { Request, Response } from 'express';
import {
  appointmentIdSchema,
  createAppointmentSchema,
  createPatientAppointmentSchema,
  updateAppointmentSchema,
  updatePatientAppointmentSchema,
} from '../schemas/appointment.schema.js';
import { appointmentService } from '../services/appointment.service.js';
import { HttpError } from '../lib/http-error.js';

const patientIdForRequest = (req: Request) => {
  if (req.auth?.groupName !== 'Patient') {
    return undefined;
  }

  if (req.auth.personType !== 'patient' || req.auth.personId === null) {
    throw new HttpError(403, 'La cuenta no tiene un perfil de paciente');
  }

  return req.auth.personId;
};

export const listAppointments = async (req: Request, res: Response) => {
  res.json(await appointmentService.findAll(patientIdForRequest(req)));
};

export const getAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  res.json(await appointmentService.findById(id, patientIdForRequest(req)));
};

export const createAppointment = async (req: Request, res: Response) => {
  const patientId = patientIdForRequest(req);

  if (patientId !== undefined) {
    const data = createPatientAppointmentSchema.parse(req.body);
    res.status(201).json(await appointmentService.createForPatient(patientId, data));
    return;
  }

  const data = createAppointmentSchema.parse(req.body);
  res.status(201).json(await appointmentService.create(data));
};

export const updateAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  const patientId = patientIdForRequest(req);

  if (patientId !== undefined) {
    const data = updatePatientAppointmentSchema.parse(req.body);
    res.json(await appointmentService.update(id, data, patientId));
    return;
  }

  const data = updateAppointmentSchema.parse(req.body);
  res.json(await appointmentService.update(id, data));
};

export const deleteAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);

  if (patientIdForRequest(req) !== undefined) {
    throw new HttpError(403, 'No puedes eliminar un turno desde esta cuenta');
  }

  await appointmentService.delete(id);
  res.status(204).send();
};
