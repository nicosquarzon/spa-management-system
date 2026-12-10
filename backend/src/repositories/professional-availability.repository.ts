import { prisma } from '../lib/prisma.js';

export const professionalAvailabilityRepository = {
  findForProfessional(professionalId: number, from: Date, to: Date) {
    return prisma.professionalAvailability.findMany({
      where: {
        professional_id: professionalId,
        starts_at: { lt: to },
        ends_at: { gt: from },
      },
      orderBy: { starts_at: 'asc' },
      include: { service: true },
    });
  },

  findForBooking(
    professionalId: number | undefined,
    serviceId: number | undefined,
    from: Date,
    to: Date,
  ) {
    return prisma.professionalAvailability.findMany({
      where: {
        ...(professionalId === undefined ? {} : { professional_id: professionalId }),
        professional: {
          is: {
            user: {
              is: {
                active: true,
                group: { is: { active: true } },
              },
            },
          },
        },
        starts_at: { lt: to },
        ends_at: { gt: from },
        ...(serviceId === undefined
          ? {}
          : { OR: [{ service_id: null }, { service_id: serviceId }] }),
      },
      orderBy: { starts_at: 'asc' },
      include: {
        professional: {
          select: {
            person_id: true,
            first_name: true,
            last_name: true,
            specialty_id: true,
            professional_services: { select: { service_id: true } },
          },
        },
        service: true,
      },
    });
  },

  findOverlapping(
    professionalId: number,
    startsAt: Date,
    endsAt: Date,
    excludeId?: number,
  ) {
    return prisma.professionalAvailability.findFirst({
      where: {
        professional_id: professionalId,
        availability_id: excludeId === undefined ? undefined : { not: excludeId },
        starts_at: { lt: endsAt },
        ends_at: { gt: startsAt },
      },
      select: { availability_id: true },
    });
  },

  async create(professionalId: number, data: {
    starts_at: Date;
    ends_at: Date;
    service_id?: number | null;
  }) {
    return prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT person_id FROM Person WHERE person_id = ${professionalId} FOR UPDATE
      `;

      const overlap = await transaction.professionalAvailability.findFirst({
        where: {
          professional_id: professionalId,
          starts_at: { lt: data.ends_at },
          ends_at: { gt: data.starts_at },
        },
        select: { availability_id: true },
      });

      if (overlap) {
        return null;
      }

      return transaction.professionalAvailability.create({
        data: {
          ...data,
          professional_id: professionalId,
        },
        include: { service: true },
      });
    });
  },

  async deleteOwned(professionalId: number, availabilityId: number) {
    return prisma.professionalAvailability.deleteMany({
      where: {
        availability_id: availabilityId,
        professional_id: professionalId,
      },
    });
  },

  findServices(serviceId?: number) {
    return prisma.service.findMany({
      where: serviceId === undefined ? undefined : { service_id: serviceId },
      select: {
        service_id: true,
        specialty_id: true,
        name: true,
        duration_minutes: true,
      },

    });
  },

  findAppointments(professionalIds: number[], from: Date, to: Date) {
    const earliestStart = new Date(from.getTime() - 8 * 60 * 60_000);

    return prisma.appointment.findMany({
      where: {
        professional_id: { in: professionalIds },
        datetime: { gte: earliestStart, lt: to },
        status: { not: 'CANCELLED' },
      },
      select: {
        datetime: true,
        end_datetime: true,
        professional_id: true,
        service: { select: { duration_minutes: true } },
      },
    });
  },
};
