import type { Request, Response } from 'express';
import {
  appointmentIdSchema,
  createAppointmentSchema,
  updateAppointmentSchema,
} from '../schemas/appointment.schema.js';
import { appointmentService } from '../services/appointment.service.js';

export const listAppointments = async (_req: Request, res: Response) => {
  res.json(await appointmentService.findAll());
};

export const getAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  res.json(await appointmentService.findById(id));
};

export const createAppointment = async (req: Request, res: Response) => {
  const data = createAppointmentSchema.parse(req.body);
  res.status(201).json(await appointmentService.create(data));
};

export const updateAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  const data = updateAppointmentSchema.parse(req.body);
  res.json(await appointmentService.update(id, data));
};

export const deleteAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  await appointmentService.delete(id);
  res.status(204).send();
};
