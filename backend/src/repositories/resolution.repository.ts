import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

type CreateResolutionData = Pick<
  Prisma.ResolutionUncheckedCreateInput,
  'appointment_id' | 'treatment' | 'notes'
>;
type UpdateResolutionData = Partial<Pick<CreateResolutionData, 'treatment' | 'notes'>>;

const resolutionInclude = {
  appointment: {
    include: {
      patient: true,
      professional: true,
      service: true,
    },
  },
} satisfies Prisma.ResolutionInclude;

export const resolutionRepository = {
  findAll() {
    return prisma.resolution.findMany({
      orderBy: { appointment_id: 'desc' },
      include: resolutionInclude,
    });
  },

  findById(appointment_id: number) {
    return prisma.resolution.findUnique({
      where: { appointment_id },
      include: resolutionInclude,
    });
  },

  appointmentExists(appointment_id: number) {
    return prisma.appointment.findUnique({
      where: { appointment_id },
      select: { appointment_id: true },
    });
  },

  create(data: CreateResolutionData) {
    return prisma.resolution.create({
      data,
      include: resolutionInclude,
    });
  },

  update(appointment_id: number, data: UpdateResolutionData) {
    return prisma.resolution.update({
      where: { appointment_id },
      data,
      include: resolutionInclude,
    });
  },

  delete(appointment_id: number) {
    return prisma.resolution.delete({
      where: { appointment_id },
    });
  },
};
