import { z } from 'zod';

const userFields = {
  username: z.string().trim().min(1).max(191),
  password: z.string().min(8).max(128),
  active: z.boolean(),
  group_id: z.number().int().positive(),
  person_id: z.number().int().positive().nullable().optional(),
};

export const userIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createUserSchema = z
  .object({
    username: userFields.username,
    password: userFields.password,
    active: userFields.active.optional(),
    group_id: userFields.group_id,
    person_id: userFields.person_id,
  })
  .strict();

export const updateUserSchema = z
  .object({
    username: userFields.username.optional(),
    password: userFields.password.optional(),
    active: userFields.active.optional(),
    group_id: userFields.group_id.optional(),
    person_id: userFields.person_id.optional(),
  })
  .strict()
  .refine((user) => Object.keys(user).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
