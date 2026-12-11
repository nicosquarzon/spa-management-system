import { Router } from 'express';
import { receiveMercadoPagoWebhook } from '../controllers/payment-checkout.controller.js';

export const paymentWebhookRouter = Router();

paymentWebhookRouter.post('/', receiveMercadoPagoWebhook);
