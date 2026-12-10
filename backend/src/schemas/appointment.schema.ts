import { z } from 'zod';
import { amountSchema } from './common.schema.js';

const appointmentFields = {
  datetime: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)),
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']),
  notes: z.string().nullable(),
  agreed_price: amountSchema.nullable(),
  patient_id: z.number().int().positive(),
  professional_id: z.number().int().positive(),
  service_id: z.number().int().positive(),
  package_booking_id: z.number().int().positive(),
};

export const appointmentIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createAppointmentSchema = z
  .object({
    datetime: appointmentFields.datetime,
    status: appointmentFields.status,
    notes: appointmentFields.notes.optional(),
    agreed_price: appointmentFields.agreed_price.optional(),
    patient_id: appointmentFields.patient_id.nullable().optional(),
    professional_id: appointmentFields.professional_id,
    service_id: appointmentFields.service_id,
    package_booking_id: appointmentFields.package_booking_id.nullable().optional(),
  })
  .strict();

export const createPatientAppointmentSchema = z
  .object({
    datetime: appointmentFields.datetime,
    notes: appointmentFields.notes.optional(),
    professional_id: appointmentFields.professional_id,
    service_id: appointmentFields.service_id,
  })
  .strict();

export const updateAppointmentSchema = z
  .object({
    datetime: appointmentFields.datetime.optional(),
    status: appointmentFields.status.optional(),
    notes: appointmentFields.notes.optional(),
    agreed_price: appointmentFields.agreed_price.optional(),
    patient_id: appointmentFields.patient_id.nullable().optional(),
    professional_id: appointmentFields.professional_id.optional(),
    service_id: appointmentFields.service_id.optional(),
    package_booking_id: appointmentFields.package_booking_id.nullable().optional(),
  })
  .strict()
  .refine((appointment) => Object.keys(appointment).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });

export const updatePatientAppointmentSchema = z
  .object({
    datetime: appointmentFields.datetime.optional(),
    notes: appointmentFields.notes.optional(),
    status: z.literal('CANCELLED').optional(),
  })
  .strict()
  .refine((appointment) => Object.keys(appointment).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
