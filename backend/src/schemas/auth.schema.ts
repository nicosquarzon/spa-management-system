import { z } from 'zod';

export const loginSchema = z
  .object({
    username: z.string().trim().min(1).max(191),
    password: z.string().min(1).max(128),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1).max(128),
    new_password: z.string().min(8).max(128),
  })
  .strict();

export const googleLoginSchema = z
  .object({
    credential: z.string().min(1).max(8192),
  })
  .strict();

const patientProfileFields = {
  first_name: z.string().trim().min(1).max(191),
  last_name: z.string().trim().min(1).max(191),
  email: z.string().trim().email().max(191).transform((email) => email.toLowerCase()),
  phone: z.string().trim().min(1).max(191),
  document_number: z.string().trim().min(1).max(191),
  address: z.string().trim().min(1).max(191),
  birth_date: z.iso.date().transform((date) => new Date(`${date}T00:00:00.000Z`)),
};

export const registerSchema = z
  .object({
    username: z.string().trim().min(1).max(191),
    password: z.string().min(8).max(128),
    ...patientProfileFields,
  })
  .strict();

export const googleRegisterSchema = z
  .object({
    credential: z.string().min(1).max(8192),
    phone: patientProfileFields.phone,
    document_number: patientProfileFields.document_number,
    address: patientProfileFields.address,
    birth_date: patientProfileFields.birth_date,
  })
  .strict();
