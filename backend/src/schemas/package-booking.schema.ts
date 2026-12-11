import { z } from 'zod';
import { amountSchema } from './common.schema.js';

const packageBookingFields = {
  booking_datetime: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)),
  agreed_price: amountSchema,
  status: z.enum(['ACTIVE', 'PENDING_PAYMENT', 'COMPLETED', 'CANCELLED']),
  patient_id: z.number().int().positive(),
  package_id: z.number().int().positive(),
};

export const packageBookingIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createPackageBookingSchema = z
  .object({
    booking_datetime: packageBookingFields.booking_datetime.optional(),
    agreed_price: packageBookingFields.agreed_price.optional(),
    status: packageBookingFields.status.default('ACTIVE'),
    patient_id: packageBookingFields.patient_id,
    package_id: packageBookingFields.package_id,
  })
  .strict();

export const updatePackageBookingSchema = z
  .object({
    booking_datetime: packageBookingFields.booking_datetime.optional(),
    agreed_price: packageBookingFields.agreed_price.optional(),
    status: packageBookingFields.status.optional(),
    patient_id: packageBookingFields.patient_id.optional(),
    package_id: packageBookingFields.package_id.optional(),
  })
  .strict()
  .refine((booking) => Object.keys(booking).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
