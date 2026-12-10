import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

const userSelect = {
  user_id: true,
  username: true,
  created_at: true,
  active: true,
  group_id: true,
  person_id: true,
} satisfies Prisma.UserSelect;

type UserData = Pick<
  Prisma.UserUncheckedCreateInput,
  'username' | 'password' | 'active' | 'group_id' | 'person_id'
>;
type UpdateUserData = Partial<UserData>;

export const userRepository = {
  findAll() {
    return prisma.user.findMany({
      select: userSelect,
      orderBy: { username: 'asc' },
    });
  },

  findById(id: number) {
    return prisma.user.findUnique({
      where: { user_id: id },
      select: userSelect,
    });
  },

  create(data: UserData) {
    return prisma.user.create({
      data,
      select: userSelect,
    });
  },

  update(id: number, data: UpdateUserData) {
    return prisma.user.update({
      where: { user_id: id },
      data,
      select: userSelect,
    });
  },

  delete(id: number) {
    return prisma.user.delete({
      where: { user_id: id },
      select: userSelect,
    });
  },
};
