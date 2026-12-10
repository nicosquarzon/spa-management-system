import type { Request, Response } from 'express';
import {
  createServiceSchema,
  serviceIdSchema,
  updateServiceSchema,
} from '../schemas/service.schema.js';
import { serviceService } from '../services/service.service.js';
import { authenticatedProfessionalId, requireProfessionalId } from '../lib/professional-access.js';

const serviceAccessForRequest = (req: Request) => ({
  professionalId: authenticatedProfessionalId(req.auth) ?? undefined,
  patient: req.auth?.personType === 'patient',
});

export const listServices = async (req: Request, res: Response) => {
  res.json(await serviceService.findAll(serviceAccessForRequest(req)));
};

export const getService = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  res.json(await serviceService.findById(id, serviceAccessForRequest(req)));
};

export const createService = async (req: Request, res: Response) => {
  const data = createServiceSchema.parse(req.body);
  const professionalId = authenticatedProfessionalId(req.auth) ?? undefined;
  res.status(201).json(await serviceService.create(data, professionalId));
};

export const updateService = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  const data = updateServiceSchema.parse(req.body);
  const professionalId = authenticatedProfessionalId(req.auth) ?? undefined;
  res.json(await serviceService.update(id, data, professionalId));
};

export const deleteService = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  const professionalId = authenticatedProfessionalId(req.auth) ?? undefined;
  await serviceService.delete(id, professionalId);
  res.status(204).send();
};

export const listServiceProfessionals = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  res.json(await serviceService.findProfessionalsForService(id, serviceAccessForRequest(req)));
};

export const assignServiceToSelf = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  const professionalId = requireProfessionalId(req.auth);
  await serviceService.assignToProfessional(id, professionalId);
  res.status(204).send();
};

export const unassignServiceFromSelf = async (req: Request, res: Response) => {
  const { id } = serviceIdSchema.parse(req.params);
  const professionalId = requireProfessionalId(req.auth);
  await serviceService.unassignFromProfessional(id, professionalId);
  res.status(204).send();
};
