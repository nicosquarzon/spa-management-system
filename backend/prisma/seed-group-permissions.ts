/// <reference types="node" />

import { permissionCatalog, permissionCodes } from '../src/constants/permissions.js';
import { prisma } from '../src/lib/prisma.js';

type GroupPermissionAssignment = {
  groupName: string;
  permissionNames: string[];
};

/*
 * These assignments add the requested permissions to the test groups.
 *
 * This seeder only adds missing links; remove assignments from the database
 * explicitly when a permission needs to be revoked.
 */
const permissionsFor = (...entities: (keyof typeof permissionCodes)[]) =>
  entities.flatMap((entity) => Object.values(permissionCodes[entity]));

const groupPermissionAssignments: GroupPermissionAssignment[] = [
  {
    groupName: 'Administrador - Prueba',
    permissionNames: permissionCatalog,
  },
  {
    groupName: 'Profesional - Prueba',
    permissionNames: [
      permissionCodes.patients.read,
      permissionCodes.specialties.read,
      ...permissionsFor('services', 'packages', 'professionals', 'appointments'),
    ],
  },
  {
    groupName: 'Paciente - Prueba',
    permissionNames: [
      ...permissionsFor('patients'),
      permissionCodes.specialties.read,
      permissionCodes.services.read,
      permissionCodes.packages.read,
      permissionCodes.professionals.read,
      permissionCodes.appointments.read,
      permissionCodes.appointments.update,
    ],
  },
];

const seedGroupPermissions = async () => {
  for (const assignment of groupPermissionAssignments) {
    const group = await prisma.permissionGroup.findUnique({
      where: { name: assignment.groupName },
      select: { group_id: true },
    });

    if (!group) {
      throw new Error(`No existe el grupo de permisos "${assignment.groupName}"`);
    }

    const permissions = await prisma.permission.findMany({
      where: { name: { in: assignment.permissionNames } },
      select: { permission_id: true, name: true },
    });

    if (permissions.length !== new Set(assignment.permissionNames).size) {
      const foundNames = new Set(permissions.map(({ name }) => name));
      const missingNames = assignment.permissionNames.filter((name) => !foundNames.has(name));
      throw new Error(`Permisos inexistentes: ${missingNames.join(', ')}`);
    }

    await prisma.permissionGroup_Permission.createMany({
      data: permissions.map(({ permission_id }) => ({
        group_id: group.group_id,
        permission_id,
      })),
      skipDuplicates: true,
    });
  }

  console.log(`Asignaciones procesadas: ${groupPermissionAssignments.length} grupos.`);
};

seedGroupPermissions()
  .catch((error: unknown) => {
    console.error('No se pudieron asignar los permisos a los grupos', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
