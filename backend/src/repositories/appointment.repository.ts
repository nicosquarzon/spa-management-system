import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isCancelledAppointment } from '../lib/appointment-status.js';
import { HttpError } from '../lib/http-error.js';
import type { PersonType } from '../types/person.types.js';

type AppointmentData = Pick<
  Prisma.AppointmentUncheckedCreateInput,
  | 'datetime'
  | 'status'
  | 'notes'
  | 'agreed_price'
  | 'patient_id'
  | 'professional_id'
  | 'service_id'
  | 'package_booking_id'
>;
type UpdateAppointmentData = Partial<AppointmentData>;

const appointmentInclude = {
  patient: true,
  professional: true,
  service: {
    include: {
      specialty: true,
    },
  },
  package_booking: {
    include: {
      package: true,
    },
  },
} satisfies Prisma.AppointmentInclude;

const adjustRemainingSessions = async (
  transaction: Prisma.TransactionClient,
  bookingId: number,
  adjustment: 'decrement' | 'increment',
) => {
  if (adjustment === 'increment') {
    await transaction.packageBooking.update({
      where: { booking_id: bookingId },
      data: { remaining_sessions: { increment: 1 } },
    });
    return;
  }

  const result = await transaction.packageBooking.updateMany({
    where: {
      booking_id: bookingId,
      status: 'ACTIVE',
      remaining_sessions: { gt: 0 },
    },
    data: { remaining_sessions: { decrement: 1 } },
  });

  if (result.count === 0) {
    throw new HttpError(409, 'La reserva no tiene turnos disponibles');
  }
};

const consumesSession = (appointment: {
  package_booking_id?: number | null;
  status: string;
}) => appointment.package_booking_id != null && !isCancelledAppointment(appointment.status);

export const appointmentRepository = {
  findAll(patientId?: number) {
    return prisma.appointment.findMany({
      where: patientId === undefined ? undefined : { patient_id: patientId },
      orderBy: { datetime: 'asc' },
      include: appointmentInclude,
    });
  },

  findById(id: number, patientId?: number) {
    return prisma.appointment.findFirst({
      where: {
        appointment_id: id,
        ...(patientId === undefined ? {} : { patient_id: patientId }),
      },
      include: appointmentInclude,
    });
  },

  findServicePrice(id: number) {
    return prisma.service.findUnique({
      where: { service_id: id },
      select: { current_price: true },
    });
  },

  personHasType(id: number, person_type: PersonType) {
    return prisma.person.findFirst({
      where: { person_id: id, person_type },
      select: { person_id: true },
    });
  },

  create(data: AppointmentData) {
    return prisma.$transaction(async (transaction) => {
      let appointmentData = data;

      if (data.package_booking_id !== undefined && data.package_booking_id !== null) {
        const booking = await transaction.packageBooking.findUnique({
          where: { booking_id: data.package_booking_id },
          select: { patient_id: true, status: true },
        });

        if (!booking) {
          throw new HttpError(404, 'Reserva de paquete no encontrada');
        }

        if (booking.status !== 'ACTIVE') {
          throw new HttpError(409, 'Solo se pueden agendar turnos en reservas activas');
        }

        if (data.patient_id !== undefined && data.patient_id !== null && data.patient_id !== booking.patient_id) {
          throw new HttpError(400, 'El paciente no coincide con el de la reserva');
        }

        appointmentData = {
          ...data,
          patient_id: data.patient_id ?? booking.patient_id,
        };

        if (consumesSession(appointmentData)) {
          await adjustRemainingSessions(transaction, data.package_booking_id, 'decrement');
        }
      }

      return transaction.appointment.create({
        data: appointmentData,
        include: appointmentInclude,
      });
    });
  },

  update(id: number, data: UpdateAppointmentData, patientId?: number) {
    return prisma.$transaction(async (transaction) => {
      const current = await transaction.appointment.findFirst({
        where: {
          appointment_id: id,
          ...(patientId === undefined ? {} : { patient_id: patientId }),
        },
        select: {
          status: true,
          patient_id: true,
          package_booking_id: true,
        },
      });

      if (!current) {
        throw new HttpError(404, 'Turno no encontrado');
      }

      const updateData = { ...data };
      const nextBookingId =
        data.package_booking_id === undefined ? current.package_booking_id : data.package_booking_id;
      const nextStatus = data.status ?? current.status;
      const nextPatientId = data.patient_id === undefined ? current.patient_id : data.patient_id;
      const bookingChanged = current.package_booking_id !== nextBookingId;

      if (nextBookingId !== null) {
        const booking = await transaction.packageBooking.findUnique({
          where: { booking_id: nextBookingId },
          select: { patient_id: true, status: true },
        });

        if (!booking) {
          throw new HttpError(404, 'Reserva de paquete no encontrada');
        }

        if (bookingChanged && booking.status !== 'ACTIVE') {
          throw new HttpError(409, 'Solo se pueden agendar turnos en reservas activas');
        }

        if (nextPatientId !== null && nextPatientId !== booking.patient_id) {
          throw new HttpError(400, 'El paciente no coincide con el de la reserva');
        }

        if (nextPatientId === null) {
          updateData.patient_id = booking.patient_id;
        }
      }

      const currentConsumes = consumesSession(current);
      const nextConsumes = nextBookingId !== null && !isCancelledAppointment(nextStatus);

      const updateResult = await transaction.appointment.updateMany({
        where: {
          appointment_id: id,
          ...(patientId === undefined ? {} : { patient_id: patientId }),
          status: current.status,
          package_booking_id: current.package_booking_id,
        },
        data: updateData,
      });

      if (updateResult.count === 0) {
        throw new HttpError(409, 'El turno fue modificado por otra operación');
      }

      if (currentConsumes && (!nextConsumes || bookingChanged) && current.package_booking_id !== null) {
        await adjustRemainingSessions(transaction, current.package_booking_id, 'increment');
      }

      if (nextConsumes && (!currentConsumes || bookingChanged) && nextBookingId !== null) {
        await adjustRemainingSessions(transaction, nextBookingId, 'decrement');
      }

      return transaction.appointment.findUniqueOrThrow({
        where: { appointment_id: id },
        include: appointmentInclude,
      });
    });
  },

  delete(id: number) {
    return prisma.$transaction(async (transaction) => {
      const appointment = await transaction.appointment.findUnique({
        where: { appointment_id: id },
        select: {
          status: true,
          package_booking_id: true,
        },
      });

      if (!appointment) {
        throw new HttpError(404, 'Turno no encontrado');
      }

      if (consumesSession(appointment) && appointment.package_booking_id !== null) {
        await adjustRemainingSessions(transaction, appointment.package_booking_id, 'increment');
      }

      await transaction.appointment.delete({
        where: { appointment_id: id },
      });
    });
  },
};
