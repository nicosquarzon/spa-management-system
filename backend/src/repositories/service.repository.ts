import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

type ServiceData = Pick<
  Prisma.ServiceUncheckedCreateInput,
  'specialty_id' | 'name' | 'description' | 'current_price'
>;
type UpdateServiceData = Partial<ServiceData>;

export const serviceRepository = {
  findAll() {
    return prisma.service.findMany({
      orderBy: { name: 'asc' },
      include: { specialty: true },
    });
  },

  findById(id: number) {
    return prisma.service.findUnique({
      where: { service_id: id },
      include: { specialty: true },
    });
  },

  create(data: ServiceData) {
    return prisma.service.create({
      data,
      include: { specialty: true },
    });
  },

  update(id: number, data: UpdateServiceData) {
    return prisma.service.update({
      where: { service_id: id },
      data,
      include: { specialty: true },
    });
  },

  delete(id: number) {
    return prisma.service.delete({
      where: { service_id: id },
    });
  },
};
