import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';

type PatientRegistrationData = {
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
  google_sub?: string;
  phone: string;
  document_number: string;
  address: string;
  birth_date: Date;
};

export const authRepository = {
  findPasswordByUserId(user_id: number) {
    return prisma.user.findUnique({
      where: { user_id },
      select: { password: true },
    });
  },

  updatePassword(user_id: number, password: string) {
    return prisma.user.update({
      where: { user_id },
      data: { password },
      select: { user_id: true },
    });
  },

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
          select: { active: true, name: true },
        },
        person: {
          select: { person_type: true, first_name: true, last_name: true },
        },
      },
    });
  },

  findForGoogleSubject(google_sub: string) {
    return prisma.user.findUnique({
      where: {
        google_sub,
      },
      select: {
        user_id: true,
        username: true,
        active: true,
        group_id: true,
        group: {
          select: { active: true, name: true },
        },
        person: {
          select: {
            person_type: true,
            first_name: true,
            last_name: true,
          },
        },
      },
    });
  },

  personEmailExists(email: string) {
    return prisma.person.findFirst({
      where: { email },
      select: { person_id: true },
    });
  },

  createPatientAccount(data: PatientRegistrationData) {
    return prisma.$transaction(async (transaction) => {
      const group = await transaction.permissionGroup.findUnique({
        where: { name: 'Patient' },
        select: { group_id: true, active: true },
      });

      if (!group || !group.active) {
        throw new HttpError(503, 'El grupo de pacientes no está disponible');
      }

      const existingPerson = await transaction.person.findFirst({
        where: { email: data.email },
        select: { person_id: true },
      });

      if (existingPerson) {
        throw new HttpError(409, 'El email ya está asociado a un perfil del sistema');
      }

      const person = await transaction.person.create({
        data: {
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          phone: data.phone,
          document_number: data.document_number,
          address: data.address,
          birth_date: data.birth_date,
          person_type: 'patient',
        },
        select: { person_id: true },
      });

      return transaction.user.create({
        data: {
          username: data.username,
          password: data.password,
          google_sub: data.google_sub,
          group_id: group.group_id,
          person_id: person.person_id,
        },
        select: {
          user_id: true,
          username: true,
          group_id: true,
          group: {
            select: { name: true },
          },
          person: {
            select: { person_type: true, first_name: true, last_name: true },
          },
        },
      });
    });
  },

  findSessionUser(user_id: number) {
    return prisma.user.findUnique({
      where: { user_id },
      select: {
        active: true,
        group: {
          select: { active: true, name: true },
        },
        person: {
          select: { person_id: true, person_type: true },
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
