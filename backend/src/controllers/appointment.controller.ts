import type { Request, Response } from 'express';
import {
  appointmentSearchSchema,
  appointmentIdSchema,
  createAppointmentSchema,
  createPatientAppointmentSchema,
  updateAppointmentSchema,
  updatePatientAppointmentSchema,
} from '../schemas/appointment.schema.js';
import { appointmentService } from '../services/appointment.service.js';
import { HttpError } from '../lib/http-error.js';
import { authenticatedPatientId } from '../lib/patient-access.js';
import { authenticatedProfessionalId, requireProfessionalId } from '../lib/professional-access.js';
import { availableSlotsSearchSchema } from '../schemas/professional-availability.schema.js';
import { professionalAvailabilityService } from '../services/professional-availability.service.js';
import { serviceService } from '../services/service.service.js';

const scopeForRequest = (req: Request) => ({
  patientId: authenticatedPatientId(req.auth) ?? undefined,
  professionalId: authenticatedProfessionalId(req.auth) ?? undefined,
});

export const listAppointments = async (req: Request, res: Response) => {
  res.json(await appointmentService.findAll(scopeForRequest(req)));
};

export const listOwnAppointments = async (req: Request, res: Response) => {
  const professionalId = requireProfessionalId(req.auth);
  const filters = appointmentSearchSchema.parse(req.query);
  res.json(await appointmentService.findAll({ professionalId }, filters));
};

export const listAvailableSlots = async (req: Request, res: Response) => {
  const filters = availableSlotsSearchSchema.parse(req.query);
  const professionalId = authenticatedProfessionalId(req.auth);

  res.json(
    await professionalAvailabilityService.findAvailableSlots({
      ...filters,
      professional_id: professionalId ?? filters.professional_id,
    }),
  );
};

export const getAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  res.json(await appointmentService.findById(id, scopeForRequest(req)));
};

export const createAppointment = async (req: Request, res: Response) => {
  const patientId = authenticatedPatientId(req.auth) ?? undefined;

  if (patientId !== undefined) {
    const data = createPatientAppointmentSchema.parse(req.body);
    res.status(201).json(await appointmentService.createForPatient(patientId, data));
    return;
  }

  const data = createAppointmentSchema.parse(req.body);
  const professionalId = authenticatedProfessionalId(req.auth);

  if (professionalId !== null && data.professional_id !== professionalId) {
    throw new HttpError(403, 'Solo puedes gestionar turnos de tu propia agenda');
  }
  if (professionalId !== null && data.service_id !== undefined && data.service_id !== null) {
    await serviceService.ensureProfessionalAssignment(professionalId, data.service_id);
  }

  res.status(201).json(await appointmentService.create(data));
};

export const updateAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  const patientId = authenticatedPatientId(req.auth) ?? undefined;
  const professionalId = authenticatedProfessionalId(req.auth) ?? undefined;

  if (patientId !== undefined) {
    const data = updatePatientAppointmentSchema.parse(req.body);
    res.json(await appointmentService.update(id, data, { patientId }));
    return;
  }

  const data = updateAppointmentSchema.parse(req.body);

  if (
    professionalId !== undefined &&
    data.professional_id !== undefined &&
    data.professional_id !== professionalId
  ) {
    throw new HttpError(403, 'Solo puedes gestionar turnos de tu propia agenda');
  }
  if (professionalId !== undefined && data.service_id !== undefined && data.service_id !== null) {
    await serviceService.ensureProfessionalAssignment(professionalId, data.service_id);
  }

  res.json(await appointmentService.update(id, data, { professionalId }));
};

export const deleteAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdSchema.parse(req.params);
  const patientId = authenticatedPatientId(req.auth);

  if (patientId !== null) {
    throw new HttpError(403, 'No puedes eliminar un turno desde esta cuenta');
  }

  const professionalId = authenticatedProfessionalId(req.auth) ?? undefined;
  await appointmentService.delete(id, { professionalId });
  res.status(204).send();
};
