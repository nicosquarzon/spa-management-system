import type { z } from 'zod';
import type { createServiceSchema, updateServiceSchema } from '../schemas/service.schema.js';

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
