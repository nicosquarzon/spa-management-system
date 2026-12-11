import { z } from 'zod';

const specialtyFields = {
  name: z.string().trim().min(1).max(191),
  description: z.string().nullable(),
  image_data: z
    .string()
    .max(4_200_000)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, {
      message: 'La imagen debe ser JPG, PNG o WebP',
    }),
};

export const specialtyIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createSpecialtySchema = z
  .object({
    name: specialtyFields.name,
    description: specialtyFields.description.optional(),
    image_data: specialtyFields.image_data.nullable().optional(),
  })
  .strict();

export const updateSpecialtySchema = z
  .object({
    name: specialtyFields.name.optional(),
    description: specialtyFields.description.optional(),
    image_data: specialtyFields.image_data.nullable().optional(),
  })
  .strict()
  .refine((specialty) => Object.keys(specialty).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
