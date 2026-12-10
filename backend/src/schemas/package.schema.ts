import { z } from 'zod';
import { priceSchema } from './common.schema.js';

const packageServiceSchema = z.object({
  service_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

const packageServicesSchema = z.array(packageServiceSchema).superRefine((services, context) => {
  const serviceIds = new Set<number>();

  services.forEach((service, index) => {
    if (serviceIds.has(service.service_id)) {
      context.addIssue({
        code: 'custom',
        path: [index, 'service_id'],
        message: 'No se puede repetir un servicio en el paquete',
      });
    }

    serviceIds.add(service.service_id);
  });
}).min(1, 'El paquete debe incluir al menos un servicio');

const packageImageSchema = z
  .string()
  .max(4_200_000)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, {
    message: 'La imagen debe ser JPG, PNG o WebP',
  });

const packageFields = {
  name: z.string().trim().min(1).max(191),
  description: z.string().nullable(),
  current_price: priceSchema,
};

export const packageIdSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const createPackageSchema = z
  .object({
    name: packageFields.name,
    description: packageFields.description.optional(),
    current_price: packageFields.current_price,
    services: packageServicesSchema,
    image_data: packageImageSchema.nullable().optional(),
  })
  .strict();

export const updatePackageSchema = z
  .object({
    name: packageFields.name.optional(),
    description: packageFields.description.optional(),
    current_price: packageFields.current_price.optional(),
    services: packageServicesSchema.optional(),
    image_data: packageImageSchema.nullable().optional(),
  })
  .strict()
  .refine((packageData) => Object.keys(packageData).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar',
  });
