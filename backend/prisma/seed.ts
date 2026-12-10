/// <reference types="node" />

import { permissionCatalog } from '../src/constants/permissions.js';
import { prisma } from '../src/lib/prisma.js';

const describePermission = (name: string) => {
  const [entity, action] = name.split('.');
  return `Permiso de ${action} para ${entity}`;
};

const seedPermissions = async () => {
  for (const name of permissionCatalog) {
    await prisma.permission.upsert({
      where: { name },
      create: {
        name,
        description: describePermission(name),
      },
      update: {
        description: describePermission(name),
      },
    });
  }
};

seedPermissions()
  .catch((error: unknown) => {
    console.error('No se pudieron cargar los permisos', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
