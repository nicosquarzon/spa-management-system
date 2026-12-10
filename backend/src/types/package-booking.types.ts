import type { z } from 'zod';
import type {
  createPackageBookingSchema,
  updatePackageBookingSchema,
} from '../schemas/package-booking.schema.js';

export type CreatePackageBookingInput = z.infer<typeof createPackageBookingSchema>;
export type UpdatePackageBookingInput = z.infer<typeof updatePackageBookingSchema>;
