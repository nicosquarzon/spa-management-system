import type { Request, Response } from 'express';
import {
  createPaymentSchema,
  paymentIdSchema,
  updatePaymentSchema,
} from '../schemas/payment.schema.js';
import { paymentService } from '../services/payment.service.js';

export const listPayments = async (_req: Request, res: Response) => {
  res.json(await paymentService.findAll());
};

export const getPayment = async (req: Request, res: Response) => {
  const { id } = paymentIdSchema.parse(req.params);
  res.json(await paymentService.findById(id));
};

export const createPayment = async (req: Request, res: Response) => {
  const data = createPaymentSchema.parse(req.body);
  res.status(201).json(await paymentService.create(data));
};

export const updatePayment = async (req: Request, res: Response) => {
  const { id } = paymentIdSchema.parse(req.params);
  const data = updatePaymentSchema.parse(req.body);
  res.json(await paymentService.update(id, data));
};

export const deletePayment = async (req: Request, res: Response) => {
  const { id } = paymentIdSchema.parse(req.params);
  await paymentService.delete(id);
  res.status(204).send();
};
