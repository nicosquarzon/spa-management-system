import { prisma } from '../lib/prisma.js';

export const authRepository = {
  findForLogin(username: string) {
    return prisma.user.findUnique({
      where: { username },
      select: {
        user_id: true,
        username: true,
        password: true,
        active: true,
        group_id: true,
        group: {
          select: { active: true },
        },
      },
    });
  },

  findSessionUser(user_id: number) {
    return prisma.user.findUnique({
      where: { user_id },
      select: {
        active: true,
        group: {
          select: { active: true },
        },
      },
    });
  },

  hasPermission(user_id: number, permissionName: string) {
    return prisma.user.findFirst({
      where: {
        user_id,
        active: true,
        group: {
          is: {
            active: true,
            permissions: {
              some: {
                permission: {
                  is: {
                    name: permissionName,
                    active: true,
                  },
                },
              },
            },
          },
        },
      },
      select: { user_id: true },
    });
  },
};
