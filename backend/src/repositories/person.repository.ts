import { prisma } from '../lib/prisma.js';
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

const personInclude = {
  specialty: true,
} satisfies Prisma.PersonInclude;

export const personRepository = {
  findAll(person_type: PersonType) {
    return prisma.person.findMany({
      where: { person_type },
      orderBy: [{ last_name: 'asc' }, { first_name: 'asc' }],
      include: personInclude,
    });
  },

  findById(id: number, person_type: PersonType) {
    return prisma.person.findFirst({
      where: { person_id: id, person_type },
      include: personInclude,
    });
  },

  create(data: CreatePersonData) {
    return prisma.person.create({
      data,
      include: personInclude,
    });
  },

  update(id: number, person_type: PersonType, data: UpdatePersonData) {
    return prisma.person.update({
      where: { person_id: id, person_type },
      data,
      include: personInclude,
    });
  },

  delete(id: number, person_type: PersonType) {
    return prisma.person.delete({
      where: { person_id: id, person_type },
    });
  },
};
