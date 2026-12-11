import { z } from 'zod';
import { priceSchema } from './common.schema.js';

const serviceFields = {
  specialty_id: z.number().int().positive(),
  name: z.string().trim().min(1).max(191),
  description: z.string().nullable(),
  current_price: priceSchema,
  duration_minutes: z.number().int().positive().max(480),
  requiere_advance: z.boolean(),
  advance_amount: priceSchema.nullable(),
};

const validateAdvance = (
  service: { requiere_advance?: boolean; advance_amount?: number | null; current_price?: number },
  context: z.RefinementCtx,
) => {
  if (service.requiere_advance && (!service.advance_amount || service.advance_amount <= 0)) {
    context.addIssue({
      code: 'custom',
      path: ['advance_amount'],
      message: 'El importe de la seña debe ser mayor que cero',
    });
  }
  if (
    service.requiere_advance &&
    service.advance_amount !== undefined &&
    service.advance_amount !== null &&
    service.current_price !== undefined &&
    service.advance_amount > service.current_price
  ) {
    context.addIssue({
      code: 'custom',
      path: ['advance_amount'],
      message: 'La seña no puede superar el precio del servicio',
    });
  }
};

export const serviceIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createServiceSchema = z
  .object({
    specialty_id: serviceFields.specialty_id,
    name: serviceFields.name,
    description: serviceFields.description.optional(),
    current_price: serviceFields.current_price,
    duration_minutes: serviceFields.duration_minutes,
    requiere_advance: serviceFields.requiere_advance.default(false),
    advance_amount: serviceFields.advance_amount.optional(),
  })
  .strict()
  .superRefine(validateAdvance);

export const updateServiceSchema = z
  .object({
    specialty_id: serviceFields.specialty_id.optional(),
    name: serviceFields.name.optional(),
    description: serviceFields.description.optional(),
    current_price: serviceFields.current_price.optional(),
    duration_minutes: serviceFields.duration_minutes.optional(),
    requiere_advance: serviceFields.requiere_advance.optional(),
    advance_amount: serviceFields.advance_amount.optional(),
  })
  .strict()
  .refine((service) => Object.keys(service).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
