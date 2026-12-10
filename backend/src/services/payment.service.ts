import { HttpError } from '../lib/http-error.js';
import { paymentRepository } from '../repositories/payment.repository.js';
import type { CreatePaymentInput, UpdatePaymentInput } from '../types/payment.types.js';

const requireExactlyOneReference = (
  packageBookingId: number | null,
  appointmentId: number | null,
) => {
  if ((packageBookingId !== null) === (appointmentId !== null)) {
    throw new HttpError(400, 'El pago debe estar asociado a una reserva de paquete o a un turno, pero no a ambos');
  }
};

export const paymentService = {
  findAll() {
    return paymentRepository.findAll();
  },

  async findById(id: number) {
    const payment = await paymentRepository.findById(id);

    if (!payment) {
      throw new HttpError(404, 'Pago no encontrado');
    }

    return payment;
  },

  create(data: CreatePaymentInput) {
    requireExactlyOneReference(data.package_booking_id ?? null, data.appointment_id ?? null);
    return paymentRepository.create(data);
  },

  async update(id: number, data: UpdatePaymentInput) {
    const existing = await this.findById(id);
    const packageBookingId =
      data.package_booking_id === undefined ? existing.package_booking_id : data.package_booking_id;
    const appointmentId =
      data.appointment_id === undefined ? existing.appointment_id : data.appointment_id;

    requireExactlyOneReference(packageBookingId, appointmentId);
    return paymentRepository.update(id, data);
  },

  async delete(id: number) {
    await this.findById(id);
    await paymentRepository.delete(id);
  },
};
