const crudPermissions = (entity: string) => ({
  read: `${entity}.read`,
  create: `${entity}.create`,
  update: `${entity}.update`,
  delete: `${entity}.delete`,
});

export const permissionCodes = {
  specialties: crudPermissions('specialties'),
  services: crudPermissions('services'),
  users: crudPermissions('users'),
  patients: crudPermissions('patients'),
  professionals: crudPermissions('professionals'),
  packages: crudPermissions('packages'),
  appointments: crudPermissions('appointments'),
  packageBookings: crudPermissions('package-bookings'),
  payments: crudPermissions('payments'),
  resolutions: crudPermissions('resolutions'),
  permissions: { read: 'permissions.read' },
  permissionGroups: { read: 'permission-groups.read' },
} as const;

export const permissionCatalog = Object.values(permissionCodes).flatMap((permissions) =>
  Object.values(permissions),
);
