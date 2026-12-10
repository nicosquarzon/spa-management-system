import type { z } from 'zod';
import type { createSpecialtySchema, updateSpecialtySchema } from '../schemas/specialty.schema.js';

export type CreateSpecialtyInput = z.infer<typeof createSpecialtySchema>;
export type UpdateSpecialtyInput = z.infer<typeof updateSpecialtySchema>;
