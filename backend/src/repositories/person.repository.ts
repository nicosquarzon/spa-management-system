import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { PersonType } from '../types/person.types.js';

type PersonData = Pick<
  Prisma.PersonUncheckedCreateInput,
  | 'first_name'
  | 'last_name'
  | 'email'
  | 'phone'
  | 'document_number'
  | 'address'
  | 'birth_date'
  | 'profile_photo'
  | 'license_number'
  | 'person_type'
  | 'specialty_id'
>;
type CreatePersonData = Omit<PersonData, 'person_type'> & { person_type: PersonType };
type UpdatePersonData = Partial<Omit<PersonData, 'person_type'>>;

const personInclude = (includeAccount: boolean): Prisma.PersonInclude => ({
  specialty: true,
  ...(includeAccount ? {
    user: {
      select: {
        user_id: true,
        username: true,
        active: true,
        group_id: true,
      },
    },
  } : {}),
});

type LinkedAccountData = {
  username?: string;
  password?: string;
  active?: boolean;
  group_id?: number;
};

export const personRepository = {
  findAccountGroup(groupId: number) {
    return prisma.permissionGroup.findUnique({
      where: { group_id: groupId },
      select: { name: true, active: true },
    });
  },

  findAll(person_type: PersonType, includeAccount = false) {
    return prisma.person.findMany({
      where: { person_type },
      orderBy: [{ last_name: 'asc' }, { first_name: 'asc' }],
      include: personInclude(includeAccount),
    });
  },

  findById(id: number, person_type: PersonType, includeAccount = false) {
    return prisma.person.findFirst({
      where: { person_id: id, person_type },
      include: personInclude(includeAccount),
    });
  },

  create(data: CreatePersonData, account: Required<Pick<LinkedAccountData, 'username' | 'password' | 'group_id'>>) {
    return prisma.$transaction(async (transaction) => {
      const person = await transaction.person.create({
        data,
        select: { person_id: true },
      });

      await transaction.user.create({
        data: {
          ...account,
          person_id: person.person_id,
        },
      });

      return transaction.person.findUniqueOrThrow({
        where: { person_id: person.person_id },
        include: personInclude(true),
      });
    });
  },

  update(
    id: number,
    person_type: PersonType,
    data: UpdatePersonData,
    account?: LinkedAccountData,
    includeAccount = false,
  ) {
    return prisma.$transaction(async (transaction) => {
      await transaction.person.update({
        where: { person_id: id, person_type },
        data,
      });

      if (account) {
        const existingAccount = await transaction.user.findUnique({
          where: { person_id: id },
          select: { user_id: true },
        });

        if (existingAccount) {
          await transaction.user.update({
            where: { user_id: existingAccount.user_id },
            data: account,
          });
        } else {
          if (!account.username || !account.password || !account.group_id) {
            throw new HttpError(400, 'Se requieren usuario, contraseña y grupo para crear la cuenta vinculada');
          }

          await transaction.user.create({
            data: {
              username: account.username,
              password: account.password,
              group_id: account.group_id,
              person_id: id,
            },
          });
        }
      }

      return transaction.person.findUniqueOrThrow({
        where: { person_id: id },
        include: personInclude(includeAccount),
      });
    });
  },

  delete(id: number, person_type: PersonType) {
    return prisma.$transaction(async (transaction) => {
      await transaction.user.deleteMany({ where: { person_id: id } });
      return transaction.person.delete({
        where: { person_id: id, person_type },
      });
    });
  },
};
