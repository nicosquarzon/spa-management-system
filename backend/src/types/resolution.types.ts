import type { z } from 'zod';
import type {
  createResolutionSchema,
  updateResolutionSchema,
} from '../schemas/resolution.schema.js';

export type CreateResolutionInput = z.infer<typeof createResolutionSchema>;
export type UpdateResolutionInput = z.infer<typeof updateResolutionSchema>;
