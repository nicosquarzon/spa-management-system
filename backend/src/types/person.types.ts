import type { z } from 'zod';
import type {
  createPatientSchema,
  createProfessionalSchema,
  updatePatientSchema,
  updateProfessionalSchema,
} from '../schemas/person.schema.js';

export type PersonType = 'patient' | 'professional';
export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type CreateProfessionalInput = z.infer<typeof createProfessionalSchema>;
export type UpdateProfessionalInput = z.infer<typeof updateProfessionalSchema>;
export type CreatePersonInput = CreatePatientInput | CreateProfessionalInput;
export type UpdatePersonInput = UpdatePatientInput | UpdateProfessionalInput;
