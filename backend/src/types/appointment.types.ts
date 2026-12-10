import type { z } from 'zod';
import type {
  createAppointmentSchema,
  createPatientAppointmentSchema,
  updateAppointmentSchema,
  updatePatientAppointmentSchema,
} from '../schemas/appointment.schema.js';

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type CreatePatientAppointmentInput = z.infer<typeof createPatientAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
export type UpdatePatientAppointmentInput = z.infer<typeof updatePatientAppointmentSchema>;
