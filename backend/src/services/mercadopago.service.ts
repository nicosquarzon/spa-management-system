import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from '../lib/http-error.js';
import { prisma } from '../lib/prisma.js';
import { paymentRepository } from '../repositories/payment.repository.js';
import { serviceRepository } from '../repositories/service.repository.js';
import { appointmentService } from './appointment.service.js';
import { packageBookingService } from './package-booking.service.js';
import { paymentService } from './payment.service.js';
import type { CreatePatientAppointmentInput } from '../types/appointment.types.js';
import type { appointmentCheckoutSchema } from '../schemas/payment.schema.js';
import type { z } from 'zod';

type CheckoutItem = {
  title: string;
  amount: number;
  payerEmail: string;
  paymentId: number;
};

type MercadoPagoPayment = {
  id: number | string;
  status: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
  date_approved?: string | null;
};

const requiredEnvironment = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new HttpError(503, `Falta configurar ${name} para procesar pagos`);
  }
  return value;
};

const absoluteUrl = (base: string, path: string) => {
  try {
    const url = new URL(path, base.endsWith('/') ? base : `${base}/`);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      (process.env.NODE_ENV === 'production' && url.protocol !== 'https:')
    ) {
      throw new Error('Unsupported protocol');
    }
    return url.toString();
  } catch {
    throw new HttpError(503, 'La URL pública de pagos no está configurada correctamente');
  }
};

const verifyWebhookSignature = (
  signature: string | undefined,
  requestId: string | undefined,
  dataId: string | undefined,
  secret: string,
) => {
  if (!signature || !requestId || !dataId) return false;

  const fields = Object.fromEntries(
    signature.split(',').map((part) => {
      const [key, ...valueParts] = part.trim().split('=');
      return [key, valueParts.join('=')];
    }),
  );
  const timestamp = fields.ts;
  const receivedSignature = fields.v1;
  if (!timestamp || !receivedSignature || !/^[a-f\d]{64}$/i.test(receivedSignature)) {
    return false;
  }

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
  const expectedSignature = createHmac('sha256', secret).update(manifest).digest();
  const actualSignature = Buffer.from(receivedSignature, 'hex');
  return actualSignature.length === expectedSignature.length &&
    timingSafeEqual(actualSignature, expectedSignature);
};

const createPreference = async ({ title, amount, payerEmail, paymentId }: CheckoutItem) => {
  const accessToken = requiredEnvironment('MERCADOPAGO_ACCESS_TOKEN');
  const frontendUrl = requiredEnvironment('FRONTEND_URL');
  const apiUrl = requiredEnvironment('API_BASE_URL');
  let response: Response;
  try {
    response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        items: [{
          id: String(paymentId),
          title,
          quantity: 1,
          unit_price: Number(amount.toFixed(2)),
          currency_id: 'ARS',
        }],
        ...(payerEmail ? { payer: { email: payerEmail } } : {}),
        external_reference: String(paymentId),
        notification_url: absoluteUrl(apiUrl, '/api/payments/webhook'),
        back_urls: {
          success: absoluteUrl(frontendUrl, '/home?paymentResult=approved'),
          failure: absoluteUrl(frontendUrl, '/home?paymentResult=failed'),
          pending: absoluteUrl(frontendUrl, '/home?paymentResult=pending'),
        },
        auto_return: 'approved',
      }),
    });
  } catch {
    throw new HttpError(502, 'No se pudo conectar con Mercado Pago para iniciar el checkout');
  }

  if (!response.ok) {
    throw new HttpError(502, 'Mercado Pago no pudo iniciar el checkout. Inténtalo nuevamente.');
  }

  let preference: { id?: string; init_point?: string };
  try {
    preference = await response.json() as { id?: string; init_point?: string };
  } catch {
    throw new HttpError(502, 'Mercado Pago devolvió una respuesta de checkout inválida');
  }

  let checkoutUrl: URL;
  try {
    checkoutUrl = new URL(preference.init_point ?? '');
  } catch {
    throw new HttpError(502, 'Mercado Pago devolvió una respuesta de checkout inválida');
  }
  if (!preference.id || !preference.init_point || checkoutUrl.protocol !== 'https:') {
    throw new HttpError(502, 'Mercado Pago devolvió una respuesta de checkout inválida');
  }

  return { preferenceId: preference.id, checkoutUrl: preference.init_point };
};

const removeCheckoutRecords = async (
  paymentId: number | undefined,
  deleteBooking: () => Promise<void>,
) => {
  if (paymentId !== undefined) await paymentService.delete(paymentId);
  await deleteBooking();
};

const compensateCheckout = async (
  error: unknown,
  paymentId: number | undefined,
  deleteBooking: () => Promise<void>,
) => {
  try {
    await removeCheckoutRecords(paymentId, deleteBooking);
  } catch (cleanupError) {
    throw new AggregateError(
      [error, cleanupError],
      'No se pudo completar ni limpiar la reserva de checkout',
    );
  }
  throw error;
};

export const mercadopagoService = {
  async createAppointmentCheckout(
    patientId: number,
    data: z.infer<typeof appointmentCheckoutSchema>,
  ) {
    const service = await serviceRepository.findById(data.service_id);
    if (!service) throw new HttpError(404, 'Servicio no encontrado');

    const useAdvance = data.payment_option === 'ADVANCE';
    if (useAdvance && !service.requiere_advance) {
      throw new HttpError(400, 'Este servicio no permite reservar con seña');
    }

    const amount = useAdvance
      ? service.advance_amount?.toNumber()
      : service.current_price.toNumber();
    if (amount === undefined || amount === null || amount <= 0) {
      throw new HttpError(400, 'El servicio no tiene un importe de pago válido');
    }

    let appointment: Awaited<ReturnType<typeof appointmentService.createForPatient>> | undefined;
    let paymentId: number | undefined;
    try {
      const appointmentData: CreatePatientAppointmentInput = {
        datetime: data.datetime,
        professional_id: data.professional_id,
        service_id: data.service_id,
        notes: data.notes ?? null,
      };
      appointment = await appointmentService.createForPatient(patientId, appointmentData);

      const payment = await paymentService.create({
        amount,
        type: useAdvance ? 'DEPOSIT' : 'FULL',
        payment_method: 'MERCADOPAGO',
        status: 'PENDING',
        appointment_id: appointment.appointment_id,
      });
      paymentId = payment.payment_id;

      const preference = await createPreference({
        title: service.name,
        amount,
        payerEmail: appointment.patient?.email ?? '',
        paymentId,
      });
      await paymentRepository.updateCheckoutDetails(paymentId, {
        preference_id: preference.preferenceId,
        checkout_url: preference.checkoutUrl,
      });
      return { checkout_url: preference.checkoutUrl };
    } catch (error) {
      if (!appointment) throw error;
      return compensateCheckout(error, paymentId, () =>
        appointmentService.delete(appointment!.appointment_id),
      );
    }
  },

  async createPackageCheckout(patientId: number, packageId: number) {
    let booking: Awaited<ReturnType<typeof packageBookingService.create>> | undefined;
    let paymentId: number | undefined;
    try {
      booking = await packageBookingService.create({
        patient_id: patientId,
        package_id: packageId,
        status: 'PENDING_PAYMENT',
      });
      const amount = booking.agreed_price.toNumber();
      const payment = await paymentService.create({
        amount,
        type: 'FULL',
        payment_method: 'MERCADOPAGO',
        status: 'PENDING',
        package_booking_id: booking.booking_id,
      });
      paymentId = payment.payment_id;

      const preference = await createPreference({
        title: booking.package.name,
        amount,
        payerEmail: booking.patient.email,
        paymentId,
      });
      await paymentRepository.updateCheckoutDetails(paymentId, {
        preference_id: preference.preferenceId,
        checkout_url: preference.checkoutUrl,
      });
      return { checkout_url: preference.checkoutUrl };
    } catch (error) {
      if (!booking) throw error;
      return compensateCheckout(error, paymentId, () =>
        packageBookingService.delete(booking!.booking_id),
      );
    }
  },

  verifyWebhook(signature: string | undefined, requestId: string | undefined, dataId: string | undefined) {
    const secret = requiredEnvironment('MERCADOPAGO_WEBHOOK_SECRET');
    return verifyWebhookSignature(signature, requestId, dataId, secret);
  },

  async processPaymentWebhook(dataId: string) {
    const accessToken = requiredEnvironment('MERCADOPAGO_ACCESS_TOKEN');
    let response: Response;
    try {
      response = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(15_000),
        },
      );
    } catch {
      throw new HttpError(502, 'No se pudo conectar con Mercado Pago para verificar el pago');
    }
    if (!response.ok) {
      throw new HttpError(502, 'No se pudo verificar el pago con Mercado Pago');
    }

    let providerPayment: MercadoPagoPayment;
    try {
      providerPayment = await response.json() as MercadoPagoPayment;
    } catch {
      throw new HttpError(502, 'Mercado Pago devolvió datos de pago inválidos');
    }
    if (String(providerPayment.id) !== dataId) {
      throw new HttpError(409, 'El identificador del pago no coincide con la notificación');
    }
    if (!providerPayment.external_reference || !/^\d+$/.test(providerPayment.external_reference)) {
      return;
    }
    const localPaymentId = Number(providerPayment.external_reference);
    if (!Number.isSafeInteger(localPaymentId) || localPaymentId <= 0) return;

    const amountInCents = Math.round(providerPayment.transaction_amount * 100);
    const nextStatus =
      providerPayment.status === 'approved'
        ? 'APPROVED'
        : ['rejected', 'cancelled', 'refunded', 'charged_back'].includes(providerPayment.status)
          ? 'DENIED'
          : 'PENDING';

    await prisma.$transaction(async (transaction) => {
      const payment = await transaction.payment.findUnique({
        where: { payment_id: localPaymentId },
      });
      if (!payment || payment.payment_method !== 'MERCADOPAGO') return;

      if (
        providerPayment.currency_id !== 'ARS' ||
        amountInCents !== Math.round(payment.amount.toNumber() * 100)
      ) {
        throw new HttpError(409, 'El importe o moneda del pago no coincide con la reserva');
      }

      if (payment.status === 'APPROVED' && nextStatus !== 'APPROVED') return;

      await transaction.payment.update({
        where: { payment_id: localPaymentId },
        data: {
          status: nextStatus,
          provider_payment_id: String(providerPayment.id),
          ...(nextStatus === 'APPROVED' && providerPayment.date_approved
            ? { datetime: new Date(providerPayment.date_approved) }
            : {}),
        },
      });

      if (nextStatus !== 'APPROVED') return;
      if (payment.package_booking_id !== null) {
        await transaction.packageBooking.updateMany({
          where: { booking_id: payment.package_booking_id, status: 'PENDING_PAYMENT' },
          data: { status: 'ACTIVE' },
        });
      }
    });
  },
};

export { verifyWebhookSignature };
