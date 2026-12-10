import { z } from 'zod';
import { amountSchema } from './common.schema.js';

const appointmentFields = {
  datetime: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)),
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']),
  end_datetime: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)),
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
    end_datetime: appointmentFields.end_datetime.optional(),
    status: appointmentFields.status,
    notes: appointmentFields.notes.optional(),
    agreed_price: appointmentFields.agreed_price.optional(),
    patient_id: appointmentFields.patient_id.nullable().optional(),
    professional_id: appointmentFields.professional_id,
    service_id: appointmentFields.service_id.nullable().optional(),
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
    end_datetime: appointmentFields.end_datetime.nullable().optional(),
    status: appointmentFields.status.optional(),
    notes: appointmentFields.notes.optional(),
    agreed_price: appointmentFields.agreed_price.optional(),
    patient_id: appointmentFields.patient_id.nullable().optional(),
    professional_id: appointmentFields.professional_id.optional(),
    service_id: appointmentFields.service_id.nullable().optional(),
    package_booking_id: appointmentFields.package_booking_id.nullable().optional(),
  })
  .strict()
  .refine((appointment) => Object.keys(appointment).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });

export const appointmentSearchSchema = z
  .object({
    from: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)).optional(),
    to: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)).optional(),
    status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']).optional(),
    service_id: z.coerce.number().int().positive().optional(),
    patient_query: z.string().trim().min(1).max(191).optional(),
  })
  .strict()
  .refine(
    ({ from, to }) => from === undefined || to === undefined || from <= to,
    { message: 'La fecha mínima debe ser anterior a la fecha máxima' },
  );

export const updatePatientAppointmentSchema = z
  .object({
    status: z.literal('CANCELLED'),
  })
  .strict()
  .refine((appointment) => Object.keys(appointment).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
