import { HttpError } from '../lib/http-error.js';
import { personRepository } from '../repositories/person.repository.js';
import type {
  CreatePersonInput,
  PersonType,
  UpdatePersonInput,
} from '../types/person.types.js';

export const personService = {
  findAll(person_type: PersonType) {
    return personRepository.findAll(person_type);
  },

  async findById(id: number, person_type: PersonType) {
    const person = await personRepository.findById(id, person_type);

    if (!person) {
      throw new HttpError(404, person_type === 'patient' ? 'Paciente no encontrado' : 'Profesional no encontrado');
    }

    return person;
  },

  create(person_type: PersonType, data: CreatePersonInput) {
    return personRepository.create({
      ...data,
      person_type,
    });
  },

  async update(id: number, person_type: PersonType, data: UpdatePersonInput) {
    await this.findById(id, person_type);
    return personRepository.update(id, person_type, data);
  },

  async delete(id: number, person_type: PersonType) {
    await this.findById(id, person_type);
    await personRepository.delete(id, person_type);
  },
};
