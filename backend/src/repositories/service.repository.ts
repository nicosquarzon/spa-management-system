import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';
import { HttpError } from '../lib/http-error.js';

type ServiceData = Pick<
  Prisma.ServiceUncheckedCreateInput,
  | 'specialty_id'
  | 'name'
  | 'description'
  | 'current_price'
  | 'duration_minutes'
  | 'requiere_advance'
  | 'advance_amount'
>;
type UpdateServiceData = Partial<ServiceData>;

const serviceInclude = { specialty: true } satisfies Prisma.ServiceInclude;

export const serviceRepository = {
  findAll() {
    return prisma.service.findMany({
      orderBy: { name: 'asc' },
      include: serviceInclude,
    });
  },

  findAllBookable() {
    return prisma.service.findMany({
      where: { professionals: { some: {} } },
      orderBy: { name: 'asc' },
      include: {
        ...serviceInclude,
        professionals: {
          select: {
            professional: {
              select: {
                specialty_id: true,
                user: { select: { active: true, group: { select: { active: true } } } },
              },
            },
          },
        },
      },
    });
  },

  findAllForSpecialty(specialtyId: number) {
    return prisma.service.findMany({
      where: { specialty_id: specialtyId },
      orderBy: { name: 'asc' },
      include: {
        ...serviceInclude,
        professionals: { select: { professional_id: true } },
      },
    });
  },

  findById(id: number) {
    return prisma.service.findUnique({
      where: { service_id: id },
      include: serviceInclude,
    });
  },

  findByIdForSpecialty(id: number, specialtyId: number) {
    return prisma.service.findFirst({
      where: { service_id: id, specialty_id: specialtyId },
      include: serviceInclude,
    });
  },

  findProfessional(professionalId: number) {
    return prisma.person.findFirst({
      where: { person_id: professionalId, person_type: 'professional' },
      select: { specialty_id: true },
    });
  },

  isAssigned(professionalId: number, serviceId: number) {
    return prisma.professional_Service.findUnique({
      where: {
        professional_id_service_id: {
          professional_id: professionalId,
          service_id: serviceId,
        },
      },
      include: {
        professional: { select: { specialty_id: true } },
        service: { select: { specialty_id: true } },
      },
    });
  },

  async create(data: ServiceData) {
    return prisma.service.create({ data, include: serviceInclude });
  },

  async createForProfessional(data: ServiceData, professionalId: number) {
    return prisma.$transaction(async (transaction) => {
      const professional = await transaction.person.findFirst({
        where: { person_id: professionalId, person_type: 'professional' },
        select: { specialty_id: true },
      });
      if (!professional?.specialty_id || professional.specialty_id !== data.specialty_id) {
        throw new HttpError(403, 'Solo puedes crear servicios de tu especialidad');
      }

      const service = await transaction.service.create({ data, include: serviceInclude });
      await transaction.professional_Service.create({
        data: { professional_id: professionalId, service_id: service.service_id },
      });
      return service;
    });
  },

  update(id: number, data: UpdateServiceData) {
    return prisma.service.update({
      where: { service_id: id },
      data,
      include: serviceInclude,
    });
  },

  updateForProfessional(id: number, data: UpdateServiceData, professionalId: number) {
    return prisma.$transaction(async (transaction) => {
      const [service, professional] = await Promise.all([
        transaction.service.findUnique({
          where: { service_id: id },
          select: { specialty_id: true },
        }),
        transaction.person.findFirst({
          where: { person_id: professionalId, person_type: 'professional' },
          select: { specialty_id: true },
        }),
      ]);
      if (!service || !professional?.specialty_id) {
        throw new HttpError(404, 'Servicio o profesional no encontrado');
      }
      if (
        service.specialty_id !== professional.specialty_id ||
        (data.specialty_id !== undefined && data.specialty_id !== professional.specialty_id)
      ) {
        throw new HttpError(403, 'Solo puedes modificar servicios de tu especialidad');
      }

      return transaction.service.update({
        where: { service_id: id },
        data,
        include: serviceInclude,
      });
    });
  },

  delete(id: number) {
    return prisma.service.delete({ where: { service_id: id } });
  },

  deleteForProfessional(id: number, professionalId: number) {
    return prisma.$transaction(async (transaction) => {
      const [service, professional] = await Promise.all([
        transaction.service.findUnique({
          where: { service_id: id },
          select: { specialty_id: true },
        }),
        transaction.person.findFirst({
          where: { person_id: professionalId, person_type: 'professional' },
          select: { specialty_id: true },
        }),
      ]);
      if (!service || !professional?.specialty_id) {
        throw new HttpError(404, 'Servicio o profesional no encontrado');
      }
      if (service.specialty_id !== professional.specialty_id) {
        throw new HttpError(403, 'Solo puedes eliminar servicios de tu especialidad');
      }
      return transaction.service.delete({ where: { service_id: id } });
    });
  },

  assignProfessional(professionalId: number, serviceId: number) {
    return prisma.$transaction(async (transaction) => {
      const [service, professional] = await Promise.all([
        transaction.service.findUnique({
          where: { service_id: serviceId },
          select: { specialty_id: true },
        }),
        transaction.person.findFirst({
          where: { person_id: professionalId, person_type: 'professional' },
          select: { specialty_id: true },
        }),
      ]);
      if (!service || !professional?.specialty_id) {
        throw new HttpError(404, 'Servicio o profesional no encontrado');
      }
      if (service.specialty_id !== professional.specialty_id) {
        throw new HttpError(403, 'Solo puedes asignarte a servicios de tu especialidad');
      }

      return transaction.professional_Service.upsert({
        where: {
          professional_id_service_id: {
            professional_id: professionalId,
            service_id: serviceId,
          },
        },
        create: { professional_id: professionalId, service_id: serviceId },
        update: {},
      });
    });
  },

  unassignProfessional(professionalId: number, serviceId: number) {
    return prisma.professional_Service.deleteMany({
      where: { professional_id: professionalId, service_id: serviceId },
    });
  },

  async findProfessionalsForService(serviceId: number) {
    const service = await prisma.service.findUnique({
      where: { service_id: serviceId },
      include: {
        professionals: {
          include: {
            professional: {
              include: { specialty: true, user: { include: { group: true } } },
            },
          },
        },
      },
    });

    if (!service) return null;

    return service.professionals
      .filter(({ professional }) => (
        professional.specialty_id === service.specialty_id &&
        professional.user?.active &&
        professional.user.group.active
      ))
      .map(({ professional }) => ({
        person_id: professional.person_id,
        first_name: professional.first_name,
        last_name: professional.last_name,
        profile_photo: professional.profile_photo,
        specialty: professional.specialty,
      }));
  },
};
