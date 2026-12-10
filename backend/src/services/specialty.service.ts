import { HttpError } from '../lib/http-error.js';
import { specialtyRepository } from '../repositories/specialty.repository.js';
import type { CreateSpecialtyInput, UpdateSpecialtyInput } from '../types/specialty.types.js';

export const specialtyService = {
  findAll() {
    return specialtyRepository.findAll();
  },

  async findById(id: number) {
    const specialty = await specialtyRepository.findById(id);

    if (!specialty) {
      throw new HttpError(404, 'Especialidad no encontrada');
    }

    return specialty;
  },

  create(data: CreateSpecialtyInput) {
    return specialtyRepository.create(data);
  },

  async update(id: number, data: UpdateSpecialtyInput) {
    await this.findById(id);
    return specialtyRepository.update(id, data);
  },

  async delete(id: number) {
    await this.findById(id);
    await specialtyRepository.delete(id);
  },
};
