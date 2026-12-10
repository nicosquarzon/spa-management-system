import { z } from 'zod';

export const amountSchema = z
  .number()
  .finite()
  .nonnegative()
  .max(99_999_999.99)
  .refine((price) => Math.abs(price * 100 - Math.round(price * 100)) < 1e-7, {
    message: 'El precio no puede tener más de dos decimales',
  });

export const priceSchema = amountSchema.refine((price) => price > 0, {
  message: 'El precio debe ser mayor que cero',
});
