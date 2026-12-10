import { prisma } from '../lib/prisma.js';

const permissionGroupInclude = {
  permissions: {
    include: {
      permission: true,
    },
  },
};

export const permissionGroupRepository = {
  findAll() {
    return prisma.permissionGroup.findMany({
      orderBy: { name: 'asc' },
      include: permissionGroupInclude,
    });
  },

  findById(id: number) {
    return prisma.permissionGroup.findUnique({
      where: { group_id: id },
      include: permissionGroupInclude,
    });
  },
};
