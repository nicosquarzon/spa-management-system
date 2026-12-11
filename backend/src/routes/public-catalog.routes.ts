import { Router } from 'express';
import { serviceService } from '../services/service.service.js';
import { specialtyService } from '../services/specialty.service.js';

export const publicCatalogRouter = Router();

publicCatalogRouter.get('/', async (_req, res) => {
  const [specialties, services, bookableServices] = await Promise.all([
    specialtyService.findAll(),
    serviceService.findAll(),
    serviceService.findAll({ patient: true }),
  ]);

  res.json({
    specialties: specialties.map(({ specialty_id, name, description, image_url }) => ({
      specialty_id,
      name,
      description,
      image_url,
    })),
    services: services.map(({ service_id, name, specialty_id }) => ({
      service_id,
      name,
      specialty_id,
    })),
    bookable_specialty_ids: [...new Set(bookableServices.map(({ specialty_id }) => specialty_id))],
  });
});
