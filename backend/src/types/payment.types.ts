import type { z } from 'zod';
import type { createPaymentSchema, updatePaymentSchema } from '../schemas/payment.schema.js';

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;
