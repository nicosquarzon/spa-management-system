import type { Request, Response } from 'express';
import {
  createPackageBookingSchema,
  packageBookingIdSchema,
  updatePackageBookingSchema,
} from '../schemas/package-booking.schema.js';
import { packageBookingService } from '../services/package-booking.service.js';

export const listPackageBookings = async (_req: Request, res: Response) => {
  res.json(await packageBookingService.findAll());
};

export const getPackageBooking = async (req: Request, res: Response) => {
  const { id } = packageBookingIdSchema.parse(req.params);
  res.json(await packageBookingService.findById(id));
};

export const createPackageBooking = async (req: Request, res: Response) => {
  const data = createPackageBookingSchema.parse(req.body);
  res.status(201).json(await packageBookingService.create(data));
};

export const updatePackageBooking = async (req: Request, res: Response) => {
  const { id } = packageBookingIdSchema.parse(req.params);
  const data = updatePackageBookingSchema.parse(req.body);
  res.json(await packageBookingService.update(id, data));
};

export const deletePackageBooking = async (req: Request, res: Response) => {
  const { id } = packageBookingIdSchema.parse(req.params);
  await packageBookingService.delete(id);
  res.status(204).send();
};
