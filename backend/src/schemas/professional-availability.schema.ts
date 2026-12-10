import { z } from 'zod';

const dateTimeString = z.iso.datetime({ offset: true });

export const availabilityIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createAvailabilitySchema = z
  .object({
    starts_at: dateTimeString,
    ends_at: dateTimeString,
    service_id: z.number().int().positive().nullable().optional(),
  })
  .superRefine((availability, context) => {
    const startsAt = new Date(availability.starts_at);
    const endsAt = new Date(availability.ends_at);
    const startsParts = availability.starts_at.split('T');
    const endsParts = availability.ends_at.split('T');

    if (startsParts[0] !== endsParts[0]) {
      context.addIssue({
        code: 'custom',
        path: ['ends_at'],
        message: 'El rango de disponibilidad debe terminar el mismo día',
      });
    }

    if (startsAt >= endsAt) {
      context.addIssue({
        code: 'custom',
        path: ['ends_at'],
        message: 'El horario de finalización debe ser posterior al de inicio',
      });
    }

    for (const [field, value] of [
      ['starts_at', startsAt],
      ['ends_at', endsAt],
    ] as const) {
      if (value.getUTCMinutes() % 30 !== 0 || value.getUTCSeconds() !== 0 || value.getUTCMilliseconds() !== 0) {
        context.addIssue({
          code: 'custom',
          path: [field],
          message: 'Los horarios deben marcar intervalos de media hora',
        });
      }
    }
  })
  .transform((availability) => ({
    ...availability,
    starts_at: new Date(availability.starts_at),
    ends_at: new Date(availability.ends_at),
  }));

export const availabilitySearchSchema = z
  .object({
    from: dateTimeString.transform((datetime) => new Date(datetime)),
    to: dateTimeString.transform((datetime) => new Date(datetime)),
  })
  .strict()
  .refine(({ from, to }) => from <= to, {
    message: 'La fecha mínima debe ser anterior a la fecha máxima',
  });

export const availableSlotsSearchSchema = z
  .object({
    from: dateTimeString.transform((datetime) => new Date(datetime)),
    to: dateTimeString.transform((datetime) => new Date(datetime)),
    service_id: z.coerce.number().int().positive(),
    professional_id: z.coerce.number().int().positive().optional(),
  })
  .strict()
  .refine(({ from, to }) => from <= to, {
    message: 'La fecha mínima debe ser anterior a la fecha máxima',
  });
