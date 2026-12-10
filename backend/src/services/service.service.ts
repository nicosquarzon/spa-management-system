import { HttpError } from '../lib/http-error.js';
import { serviceRepository } from '../repositories/service.repository.js';
import type { CreateServiceInput, UpdateServiceInput } from '../types/service.types.js';

export const serviceService = {
  findAll() {
    return serviceRepository.findAll();
  },

  async findById(id: number) {
    const service = await serviceRepository.findById(id);

    if (!service) {
      throw new HttpError(404, 'Servicio no encontrado');
    }

    return service;
  },

  create(data: CreateServiceInput) {
    return serviceRepository.create(data);
  },

  async update(id: number, data: UpdateServiceInput) {
    await this.findById(id);
    return serviceRepository.update(id, data);
  },

  async delete(id: number) {
    await this.findById(id);
    await serviceRepository.delete(id);
  },
};
