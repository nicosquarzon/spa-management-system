import { z } from 'zod';

export const resolutionIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createResolutionSchema = z
  .object({
    appointment_id: z.number().int().positive(),
    treatment: z.string().trim().min(1),
    notes: z.string().nullable().optional(),
  })
  .strict();

export const updateResolutionSchema = z
  .object({
    treatment: z.string().trim().min(1).optional(),
    notes: z.string().nullable().optional(),
  })
  .strict()
  .refine((resolution) => Object.keys(resolution).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
