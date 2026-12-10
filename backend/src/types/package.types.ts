import type { z } from 'zod';
import type {
  createPackageSchema,
  updatePackageSchema,
} from '../schemas/package.schema.js';

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
