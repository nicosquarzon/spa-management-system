import { z } from 'zod';
import { priceSchema } from './common.schema.js';

const serviceFields = {
  specialty_id: z.number().int().positive(),
  name: z.string().trim().min(1).max(191),
  description: z.string().nullable(),
  current_price: priceSchema,
  duration_minutes: z.number().int().positive().max(480),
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
  })
  .strict();

export const updateServiceSchema = z
  .object({
    specialty_id: serviceFields.specialty_id.optional(),
    name: serviceFields.name.optional(),
    description: serviceFields.description.optional(),
    current_price: serviceFields.current_price.optional(),
    duration_minutes: serviceFields.duration_minutes.optional(),
  })
  .strict()
  .refine((service) => Object.keys(service).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
