import { HttpError } from '../lib/http-error.js';
import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

type PackageTerms = {
  session_count: number;
  current_price: Prisma.PackageBookingUncheckedCreateInput['agreed_price'];
};

type CreatePackageBookingData = Pick<
  Prisma.PackageBookingUncheckedCreateInput,
  'patient_id' | 'package_id' | 'status'
> &
  Partial<Pick<Prisma.PackageBookingUncheckedCreateInput, 'booking_datetime' | 'agreed_price'>>;

type UpdatePackageBookingData = Partial<
  Pick<
    Prisma.PackageBookingUncheckedCreateInput,
    'booking_datetime' | 'agreed_price' | 'patient_id' | 'package_id' | 'status'
  >
>;

const packageBookingInclude = {
  patient: true,
  package: {
    include: {
      services: {
        include: {
          service: true,
        },
      },
    },
  },
  appointments: {
    orderBy: { datetime: 'asc' },
    include: {
      patient: true,
      professional: true,
      service: true,
    },
  },
  payments: {
    where: { payment_method: 'MERCADOPAGO' },
    select: {
      payment_id: true,
      amount: true,
      type: true,
      status: true,
      checkout_url: true,
    },
  },
} satisfies Prisma.PackageBookingInclude;

export const packageBookingRepository = {
  findAll() {
    return prisma.packageBooking.findMany({
      orderBy: { booking_datetime: 'desc' },
      include: packageBookingInclude,
    });
  },

  findForPatient(patientId: number) {
    return prisma.packageBooking.findMany({
      where: { patient_id: patientId, status: { in: ['ACTIVE', 'PENDING_PAYMENT'] } },
      orderBy: { booking_datetime: 'desc' },
      include: packageBookingInclude,
    });
  },

  findById(id: number) {
    return prisma.packageBooking.findUnique({
      where: { booking_id: id },
      include: packageBookingInclude,
    });
  },

  findPackageTerms(id: number) {
    return prisma.package.findUnique({
      where: { package_id: id },
      select: {
        session_count: true,
        current_price: true,
      },
    });
  },

  create(data: CreatePackageBookingData, packageTerms: PackageTerms) {
    return prisma.packageBooking.create({
      data: {
        ...data,
        agreed_price: data.agreed_price ?? packageTerms.current_price,
        remaining_sessions: packageTerms.session_count,
      },
      include: packageBookingInclude,
    });
  },

  update(
    id: number,
    data: UpdatePackageBookingData,
    packageTerms?: PackageTerms,
  ) {
    return prisma.$transaction(async (transaction) => {
      const current = await transaction.packageBooking.findUnique({
        where: { booking_id: id },
        select: {
          patient_id: true,
          package_id: true,
        },
      });

      if (!current) {
        throw new HttpError(404, 'Reserva de paquete no encontrada');
      }

      const packageChanged =
        data.package_id !== undefined && data.package_id !== current.package_id;
      const patientChanged =
        data.patient_id !== undefined && data.patient_id !== current.patient_id;

      if (packageChanged || patientChanged) {
        const appointmentCount = await transaction.appointment.count({
          where: { package_booking_id: id },
        });

        if (appointmentCount > 0) {
          throw new HttpError(
            409,
            'No se puede cambiar el paquete o paciente de una reserva que ya tiene turnos',
          );
        }
      }

      const updateData: UpdatePackageBookingData & { remaining_sessions?: number } = {
        ...data,
      };

      if (packageChanged && packageTerms !== undefined) {
        updateData.remaining_sessions = packageTerms.session_count;

        if (data.agreed_price === undefined) {
          updateData.agreed_price = packageTerms.current_price;
        }
      }

      return transaction.packageBooking.update({
        where: { booking_id: id },
        data: updateData,
        include: packageBookingInclude,
      });
    });
  },

  delete(id: number) {
    return prisma.packageBooking.delete({
      where: { booking_id: id },
    });
  },
};
