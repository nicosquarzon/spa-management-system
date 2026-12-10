import { prisma } from '../lib/prisma.js';

export const permissionRepository = {
  findAll() {
    return prisma.permission.findMany({
      orderBy: { name: 'asc' },
    });
  },

  findById(id: number) {
    return prisma.permission.findUnique({
      where: { permission_id: id },
    });
  },
};
