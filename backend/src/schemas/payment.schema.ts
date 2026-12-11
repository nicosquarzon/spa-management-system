import { z } from 'zod';
import { priceSchema } from './common.schema.js';

const paymentFields = {
  datetime: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)),
  amount: priceSchema,
  type: z.enum(['DEPOSIT', 'BALANCE', 'FULL']),
  payment_method: z.enum(['CASH', 'TRANSFER', 'CARD', 'MERCADOPAGO']),
  status: z.enum(['APPROVED', 'DENIED', 'PENDING']),
  package_booking_id: z.number().int().positive(),
  appointment_id: z.number().int().positive(),
};

export const appointmentCheckoutSchema = z
  .object({
    datetime: z.iso.datetime({ offset: true }).transform((datetime) => new Date(datetime)),
    professional_id: z.number().int().positive(),
    service_id: z.number().int().positive(),
    notes: z.string().nullable().optional(),
    payment_option: z.enum(['ADVANCE', 'FULL']).default('FULL'),
  })
  .strict();

export const packageCheckoutSchema = z
  .object({
    package_id: z.number().int().positive(),
  })
  .strict();

const hasExactlyOneReference = (
  packageBookingId: number | null | undefined,
  appointmentId: number | null | undefined,
) => (packageBookingId != null) !== (appointmentId != null);

export const paymentIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createPaymentSchema = z
  .object({
    datetime: paymentFields.datetime.optional(),
    amount: paymentFields.amount,
    type: paymentFields.type,
    payment_method: paymentFields.payment_method,
    status: paymentFields.status,
    package_booking_id: paymentFields.package_booking_id.nullable().optional(),
    appointment_id: paymentFields.appointment_id.nullable().optional(),
  })
  .strict()
  .superRefine((payment, context) => {
    if (!hasExactlyOneReference(payment.package_booking_id, payment.appointment_id)) {
      context.addIssue({
        code: 'custom',
        path: ['package_booking_id'],
        message: 'El pago debe estar asociado a una reserva de paquete o a un turno, pero no a ambos',
      });
    }
  });

export const updatePaymentSchema = z
  .object({
    datetime: paymentFields.datetime.optional(),
    amount: paymentFields.amount.optional(),
    type: paymentFields.type.optional(),
    payment_method: paymentFields.payment_method.optional(),
    status: paymentFields.status.optional(),
    package_booking_id: paymentFields.package_booking_id.nullable().optional(),
    appointment_id: paymentFields.appointment_id.nullable().optional(),
  })
  .strict()
  .refine((payment) => Object.keys(payment).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
