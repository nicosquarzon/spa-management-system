import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

type PaymentData = Pick<
  Prisma.PaymentUncheckedCreateInput,
  | 'datetime'
  | 'amount'
  | 'type'
  | 'payment_method'
  | 'status'
  | 'package_booking_id'
  | 'appointment_id'
>;
type UpdatePaymentData = Partial<PaymentData>;
type CheckoutDetails = Pick<
  Prisma.PaymentUncheckedUpdateInput,
  'preference_id' | 'checkout_url'
>;

const paymentInclude = {
  package_booking: {
    include: {
      package: true,
      patient: true,
    },
  },
  appointment: {
    include: {
      patient: true,
      professional: true,
      service: true,
    },
  },
} satisfies Prisma.PaymentInclude;

export const paymentRepository = {
  findAll() {
    return prisma.payment.findMany({
      orderBy: { datetime: 'desc' },
      include: paymentInclude,
    });
  },

  findById(id: number) {
    return prisma.payment.findUnique({
      where: { payment_id: id },
      include: paymentInclude,
    });
  },

  create(data: PaymentData) {
    return prisma.payment.create({
      data,
      include: paymentInclude,
    });
  },

  update(id: number, data: UpdatePaymentData) {
    return prisma.payment.update({
      where: { payment_id: id },
      data,
      include: paymentInclude,
    });
  },

  updateCheckoutDetails(id: number, data: CheckoutDetails) {
    return prisma.payment.update({
      where: { payment_id: id },
      data,
      include: paymentInclude,
    });
  },

  delete(id: number) {
    return prisma.payment.delete({
      where: { payment_id: id },
    });
  },
};
