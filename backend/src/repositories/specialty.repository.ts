import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

type CreateSpecialtyData = Pick<Prisma.SpecialtyCreateInput, 'name' | 'description'>;
type UpdateSpecialtyData = Pick<Prisma.SpecialtyUpdateInput, 'name' | 'description'>;

export const specialtyRepository = {
  findAll() {
    return prisma.specialty.findMany({
      orderBy: { name: 'asc' },
    });
  },

  findById(id: number) {
    return prisma.specialty.findUnique({
      where: { specialty_id: id },
    });
  },

  create(data: CreateSpecialtyData) {
    return prisma.specialty.create({ data });
  },

  update(id: number, data: UpdateSpecialtyData) {
    return prisma.specialty.update({
      where: { specialty_id: id },
      data,
    });
  },

  delete(id: number) {
    return prisma.specialty.delete({
      where: { specialty_id: id },
    });
  },
};
