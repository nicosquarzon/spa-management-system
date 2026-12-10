import type { z } from 'zod';
import type {
  createAppointmentSchema,
  updateAppointmentSchema,
} from '../schemas/appointment.schema.js';

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
