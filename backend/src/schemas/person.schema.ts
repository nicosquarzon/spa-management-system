import { z } from 'zod';

const personFields = {
  first_name: z.string().trim().min(1).max(191),
  last_name: z.string().trim().min(1).max(191),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(1).max(191),
  document_number: z.string().trim().min(1).max(191),
  address: z.string().trim().min(1).max(191),
  birth_date: z.iso.date().transform((date) => new Date(`${date}T00:00:00.000Z`)),
  profile_photo: z
    .string()
    .max(700_000)
    .regex(/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/)
    .nullable(),
  license_number: z.string().trim().min(1).max(191).nullable(),
  specialty_id: z.number().int().positive().nullable(),
};

const createAccountSchema = z.object({
  username: z.string().trim().min(1).max(191),
  password: z.string().min(8).max(128),
  group_id: z.number().int().positive(),
}).strict();

const updateAccountSchema = z.object({
  username: z.string().trim().min(1).max(191).optional(),
  password: z.string().min(8).max(128).optional(),
  active: z.boolean().optional(),
  group_id: z.number().int().positive().optional(),
}).strict().refine((account) => Object.keys(account).length > 0, {
  message: 'Debe proporcionar al menos un campo para actualizar la cuenta',
});

export const personIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createPatientSchema = z
  .object({
    first_name: personFields.first_name,
    last_name: personFields.last_name,
    email: personFields.email,
    phone: personFields.phone,
    document_number: personFields.document_number,
    address: personFields.address,
    birth_date: personFields.birth_date,
    profile_photo: personFields.profile_photo.optional(),
    account: createAccountSchema,
  })
  .strict();

export const updatePatientSchema = z
  .object({
    first_name: personFields.first_name.optional(),
    last_name: personFields.last_name.optional(),
    email: personFields.email.optional(),
    phone: personFields.phone.optional(),
    document_number: personFields.document_number.optional(),
    address: personFields.address.optional(),
    birth_date: personFields.birth_date.optional(),
    profile_photo: personFields.profile_photo.optional(),
    account: updateAccountSchema.optional(),
  })
  .strict()
  .refine((patient) => Object.keys(patient).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });

export const createProfessionalSchema = z
  .object({
    first_name: personFields.first_name,
    last_name: personFields.last_name,
    email: personFields.email,
    phone: personFields.phone,
    document_number: personFields.document_number,
    address: personFields.address,
    birth_date: personFields.birth_date,
    license_number: personFields.license_number.optional(),
    specialty_id: personFields.specialty_id.optional(),
    account: createAccountSchema,
  })
  .strict();

export const updateProfessionalSchema = z
  .object({
    first_name: personFields.first_name.optional(),
    last_name: personFields.last_name.optional(),
    email: personFields.email.optional(),
    phone: personFields.phone.optional(),
    document_number: personFields.document_number.optional(),
    address: personFields.address.optional(),
    birth_date: personFields.birth_date.optional(),
    license_number: personFields.license_number.optional(),
    specialty_id: personFields.specialty_id.optional(),
    account: updateAccountSchema.optional(),
  })
  .strict()
  .refine((professional) => Object.keys(professional).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
