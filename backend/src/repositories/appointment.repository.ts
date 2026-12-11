import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isCancelledAppointment } from '../lib/appointment-status.js';
import { HttpError } from '../lib/http-error.js';
import type { PersonType } from '../types/person.types.js';

type AppointmentData = Pick<
  Prisma.AppointmentUncheckedCreateInput,
  | 'datetime'
  | 'end_datetime'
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
  findAll(
    scope: { patientId?: number; professionalId?: number } = {},
    filters: {
      from?: Date;
      to?: Date;
      status?: string;
      service_id?: number;
      patient_query?: string;
    } = {},
  ) {
    const patientSearch = filters.patient_query
      ?.split(/\s+/)
      .filter(Boolean)
      .map((term) => ({
        OR: [
          { document_number: { contains: term } },
          { first_name: { contains: term } },
          { last_name: { contains: term } },
        ],
      }));

    return prisma.appointment.findMany({
      where: {
        ...(scope.patientId === undefined ? {} : { patient_id: scope.patientId }),
        ...(scope.professionalId === undefined
          ? {}
          : { professional_id: scope.professionalId }),
        ...(filters.from === undefined && filters.to === undefined
          ? {}
          : {
              datetime: {
                ...(filters.from === undefined ? {} : { gte: filters.from }),
                ...(filters.to === undefined ? {} : { lte: filters.to }),
              },
            }),
        ...(filters.status === undefined ? {} : { status: filters.status }),
        ...(filters.service_id === undefined ? {} : { service_id: filters.service_id }),
        ...(patientSearch === undefined
          ? {}
          : {
              patient: {
                is: {
                  AND: patientSearch,
                },
              },
            }),
      },
      orderBy: { datetime: 'asc' },
      include: appointmentInclude,
    });
  },

  findById(
    id: number,
    scope: { patientId?: number; professionalId?: number } = {},
  ) {
    return prisma.appointment.findFirst({
      where: {
        appointment_id: id,
        ...(scope.patientId === undefined ? {} : { patient_id: scope.patientId }),
        ...(scope.professionalId === undefined
          ? {}
          : { professional_id: scope.professionalId }),
      },
      include: appointmentInclude,
    });
  },

  findServicePrice(id: number) {
    return prisma.service.findUnique({
      where: { service_id: id },
      select: { current_price: true, duration_minutes: true },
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

  async createPatientBooking(data: {
    datetime: Date;
    professional_id: number;
    patient_id: number;
    service_id: number;
    notes?: string | null;
    agreed_price: number;
  }) {
    return prisma.$transaction(
      async (transaction) => {
        const service = await transaction.service.findUnique({
          where: { service_id: data.service_id },
          select: { duration_minutes: true },
        });

        if (!service) {
          throw new HttpError(404, 'Servicio no encontrado');
        }

        const activeProfessional = await transaction.person.findFirst({
          where: {
            person_id: data.professional_id,
            person_type: 'professional',
            user: {
              is: {
                active: true,
                group: { is: { active: true } },
              },
            },
          },
          select: { person_id: true },
        });
        if (!activeProfessional) {
          throw new HttpError(404, 'Profesional no disponible');
        }

        const professionalService = await transaction.professional_Service.findUnique({
          where: {
            professional_id_service_id: {
              professional_id: data.professional_id,
              service_id: data.service_id,
            },
          },
          include: {
            professional: { select: { specialty_id: true } },
            service: { select: { specialty_id: true } },
          },
        });
        if (
          !professionalService ||
          professionalService.professional.specialty_id !== professionalService.service.specialty_id
        ) {
          throw new HttpError(403, 'El profesional no está asignado a este servicio');
        }

        const endDatetime = new Date(
          data.datetime.getTime() + service.duration_minutes * 60_000,
        );
        const availability = await transaction.professionalAvailability.findFirst({
          where: {
            professional_id: data.professional_id,
            starts_at: { lte: data.datetime },
            ends_at: { gte: endDatetime },
            OR: [{ service_id: null }, { service_id: data.service_id }],
          },
          orderBy: { starts_at: 'asc' },
        });

        if (
          !availability ||
          (data.datetime.getTime() - availability.starts_at.getTime()) % (30 * 60_000) !== 0
        ) {
          throw new HttpError(409, 'El horario ya no está disponible para ese servicio');
        }

        await transaction.$queryRaw`
          SELECT availability_id
          FROM ProfessionalAvailability
          WHERE availability_id = ${availability.availability_id}
          FOR UPDATE
        `;

        const currentAvailability = await transaction.professionalAvailability.findUnique({
          where: { availability_id: availability.availability_id },
        });

        if (
          !currentAvailability ||
          currentAvailability.starts_at > data.datetime ||
          currentAvailability.ends_at < endDatetime ||
          (currentAvailability.service_id !== null &&
            currentAvailability.service_id !== data.service_id)
        ) {
          throw new HttpError(409, 'El horario ya no está disponible para ese servicio');
        }

        const previousAppointments = await transaction.appointment.findMany({
          where: {
            professional_id: data.professional_id,
            datetime: {
              gte: new Date(data.datetime.getTime() - 8 * 60 * 60_000),
              lt: endDatetime,
            },
            status: { not: 'CANCELLED' },
          },
          select: {
            datetime: true,
            end_datetime: true,
            service: { select: { duration_minutes: true } },
          },
        });
        const overlaps = previousAppointments.some((appointment) => {
          const currentEnd =
            appointment.end_datetime ??
            new Date(
              appointment.datetime.getTime() +
                (appointment.service?.duration_minutes ?? 30) * 60_000,
            );

          return data.datetime < currentEnd && endDatetime > appointment.datetime;
        });

        if (overlaps) {
          throw new HttpError(409, 'El horario acaba de ser reservado');
        }

        return transaction.appointment.create({
          data: {
            ...data,
            datetime: data.datetime,
            end_datetime: endDatetime,
            status: 'PENDING',
            package_booking_id: null,
          },
          include: appointmentInclude,
        });
      },
      { isolationLevel: 'Serializable' },
    );
  },

  update(
    id: number,
    data: UpdateAppointmentData,
    scope: { patientId?: number; professionalId?: number } = {},
  ) {
    return prisma.$transaction(async (transaction) => {
      const current = await transaction.appointment.findFirst({
        where: {
          appointment_id: id,
          ...(scope.patientId === undefined ? {} : { patient_id: scope.patientId }),
          ...(scope.professionalId === undefined
            ? {}
            : { professional_id: scope.professionalId }),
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
          ...(scope.patientId === undefined ? {} : { patient_id: scope.patientId }),
          ...(scope.professionalId === undefined
            ? {}
            : { professional_id: scope.professionalId }),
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

  delete(id: number, scope: { professionalId?: number } = {}) {
    return prisma.$transaction(async (transaction) => {
      const appointment = await transaction.appointment.findFirst({
        where: {
          appointment_id: id,
          ...(scope.professionalId === undefined
            ? {}
            : { professional_id: scope.professionalId }),
        },
        select: {
          status: true,
          package_booking_id: true,
        },
      });

      if (!appointment) {
        throw new HttpError(404, 'Turno no encontrado');
      }

      const deleteResult = await transaction.appointment.deleteMany({
        where: {
          appointment_id: id,
          ...(scope.professionalId === undefined
            ? {}
            : { professional_id: scope.professionalId }),
        },
      });
      if (deleteResult.count === 0) {
        throw new HttpError(404, 'Turno no encontrado');
      }

      if (consumesSession(appointment) && appointment.package_booking_id !== null) {
        await adjustRemainingSessions(transaction, appointment.package_booking_id, 'increment');
      }
    });
  },
};
