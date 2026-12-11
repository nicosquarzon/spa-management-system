import { HttpError } from '../lib/http-error.js';
import { uploadSpecialtyImage } from '../lib/cloudinary.js';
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

  async create(data: CreateSpecialtyInput) {
    const { image_data, ...specialty } = data;
    return specialtyRepository.create({
      ...specialty,
      image_url: image_data ? await uploadSpecialtyImage(image_data) : null,
    });
  },

  async update(id: number, data: UpdateSpecialtyInput) {
    await this.findById(id);
    const { image_data, ...specialty } = data;
    return specialtyRepository.update(id, {
      ...specialty,
      ...(image_data === undefined
        ? {}
        : { image_url: image_data === null ? null : await uploadSpecialtyImage(image_data) }),
    });
  },

  async delete(id: number) {
    await this.findById(id);
    await specialtyRepository.delete(id);
  },
};
