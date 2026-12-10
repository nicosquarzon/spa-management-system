import { z } from 'zod';

const specialtyFields = {
  name: z.string().trim().min(1).max(191),
  description: z.string().nullable(),
};

export const specialtyIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createSpecialtySchema = z
  .object({
    name: specialtyFields.name,
    description: specialtyFields.description.optional(),
  })
  .strict();

export const updateSpecialtySchema = z
  .object({
    name: specialtyFields.name.optional(),
    description: specialtyFields.description.optional(),
  })
  .strict()
  .refine((specialty) => Object.keys(specialty).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
