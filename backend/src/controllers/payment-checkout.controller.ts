import type { Request, Response } from 'express';
import { HttpError } from '../lib/http-error.js';
import { authenticatedPatientId } from '../lib/patient-access.js';
import {
  appointmentCheckoutSchema,
  packageCheckoutSchema,
} from '../schemas/payment.schema.js';
import { mercadopagoService } from '../services/mercadopago.service.js';

export const checkoutAppointment = async (req: Request, res: Response) => {
  const patientId = authenticatedPatientId(req.auth);
  if (patientId === null) {
    throw new HttpError(403, 'El checkout de turnos está disponible solo para pacientes');
  }

  const data = appointmentCheckoutSchema.parse(req.body);
  res.status(201).json(await mercadopagoService.createAppointmentCheckout(patientId, data));
};

export const checkoutPackage = async (req: Request, res: Response) => {
  const patientId = authenticatedPatientId(req.auth);
  if (patientId === null) {
    throw new HttpError(403, 'El checkout de paquetes está disponible solo para pacientes');
  }

  const data = packageCheckoutSchema.parse(req.body);
  res.status(201).json(
    await mercadopagoService.createPackageCheckout(patientId, data.package_id),
  );
};

export const receiveMercadoPagoWebhook = async (req: Request, res: Response) => {
  const dataId = req.query['data.id'];
  const paymentId = typeof dataId === 'string' ? dataId : undefined;
  const validSignature = mercadopagoService.verifyWebhook(
    req.get('x-signature'),
    req.get('x-request-id'),
    paymentId,
  );
  if (!validSignature || !paymentId || !/^\d+$/.test(paymentId)) {
    throw new HttpError(401, 'La firma de la notificación de pago no es válida');
  }

  const notificationType = req.query.type ?? req.body?.type;
  if (notificationType === 'payment') {
    await mercadopagoService.processPaymentWebhook(paymentId);
  }
  res.sendStatus(200);
};
