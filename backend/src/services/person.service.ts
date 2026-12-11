import { HttpError } from '../lib/http-error.js';
import { hashPassword } from '../lib/password.js';
import { personRepository } from '../repositories/person.repository.js';
import type {
  CreatePersonInput,
  PersonType,
  UpdatePersonInput,
} from '../types/person.types.js';

export const personService = {
  findAll(person_type: PersonType, includeAccount = false) {
    return personRepository.findAll(person_type, includeAccount);
  },

  async findById(id: number, person_type: PersonType, includeAccount = false) {
    const person = await personRepository.findById(id, person_type, includeAccount);

    if (!person) {
      throw new HttpError(404, person_type === 'patient' ? 'Paciente no encontrado' : 'Profesional no encontrado');
    }

    return person;
  },

  async create(person_type: PersonType, data: CreatePersonInput) {
    const { account, ...personData } = data;
    await this.ensureAccountGroup(person_type, account.group_id);
    return personRepository.create(
      { ...personData, person_type },
      { ...account, password: await hashPassword(account.password) },
    );
  },

  async update(id: number, person_type: PersonType, data: UpdatePersonInput, includeAccount = false) {
    const existing = await this.findById(id, person_type, true);
    const { account, ...personData } = data;

    if (!account) {
      return personRepository.update(id, person_type, personData, undefined, includeAccount);
    }

    if (!existing.user && (!account.username || !account.password || !account.group_id)) {
      throw new HttpError(400, 'Se requieren usuario, contraseña y grupo para crear la cuenta vinculada');
    }

    if (account.group_id !== undefined) {
      await this.ensureAccountGroup(person_type, account.group_id);
    }

    return personRepository.update(id, person_type, personData, {
      ...account,
      ...(account.password === undefined ? {} : { password: await hashPassword(account.password) }),
    }, includeAccount);
  },

  async delete(id: number, person_type: PersonType) {
    await this.findById(id, person_type);
    await personRepository.delete(id, person_type);
  },

  async ensureAccountGroup(person_type: PersonType, groupId: number) {
    const group = await personRepository.findAccountGroup(groupId);
    const expectedRoleName = person_type === 'patient' ? /patient|paciente/i : /professional|profesional/i;

    if (!group || !group.active || !expectedRoleName.test(group.name) || /admin|administrador/i.test(group.name)) {
      throw new HttpError(400, 'El grupo de permisos no corresponde al tipo de perfil');
    }
  },
};
