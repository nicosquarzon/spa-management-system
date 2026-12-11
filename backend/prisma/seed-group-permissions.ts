/// <reference types="node" />

import {
  patientPermissionAllowlist,
  permissionCatalog,
  permissionCodes,
} from '../src/constants/permissions.js';
import { prisma } from '../src/lib/prisma.js';

type GroupPermissionAssignment = {
  groupName: string;
  permissionNames: readonly string[];
  createIfMissing?: boolean;
  synchronize?: boolean;
};

/*
 * Test groups only add missing links. The public Patient group is synchronized
 * to its allowlist so it cannot retain broader permissions from prior setup.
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
      permissionCodes.appointments.create,
      permissionCodes.appointments.update,
      permissionCodes.packageBookings.purchase,
    ],
  },
  {
    groupName: 'Patient',
    createIfMissing: true,
    synchronize: true,
    permissionNames: patientPermissionAllowlist,
  },
];

const seedGroupPermissions = async () => {
  for (const assignment of groupPermissionAssignments) {
    let group = await prisma.permissionGroup.findUnique({
      where: { name: assignment.groupName },
      select: { group_id: true },
    });

    if (!group && assignment.createIfMissing) {
      group = await prisma.permissionGroup.create({
        data: {
          name: assignment.groupName,
          description: 'Grupo para pacientes registrados.',
        },
        select: { group_id: true },
      });
    }

    if (!group) {
      throw new Error(`No existe el grupo de permisos "${assignment.groupName}"`);
    }

    const permissions = await prisma.permission.findMany({
      where: { name: { in: [...assignment.permissionNames] } },
      select: { permission_id: true, name: true },
    });

    if (permissions.length !== new Set(assignment.permissionNames).size) {
      const foundNames = new Set(permissions.map(({ name }) => name));
      const missingNames = assignment.permissionNames.filter((name) => !foundNames.has(name));
      throw new Error(`Permisos inexistentes: ${missingNames.join(', ')}`);
    }

    if (assignment.synchronize) {
      await prisma.permissionGroup_Permission.deleteMany({
        where: {
          group_id: group.group_id,
          permission_id: { notIn: permissions.map(({ permission_id }) => permission_id) },
        },
      });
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
