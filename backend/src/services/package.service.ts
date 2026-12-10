import { HttpError } from '../lib/http-error.js';
import { packageRepository } from '../repositories/package.repository.js';
import type { CreatePackageInput, UpdatePackageInput } from '../types/package.types.js';

export const packageService = {
  findAll() {
    return packageRepository.findAll();
  },

  async findById(id: number) {
    const packageData = await packageRepository.findById(id);

    if (!packageData) {
      throw new HttpError(404, 'Paquete no encontrado');
    }

    return packageData;
  },

  create(data: CreatePackageInput) {
    const { services, ...packageData } = data;
    return packageRepository.create(packageData, services);
  },

  async update(id: number, data: UpdatePackageInput) {
    await this.findById(id);

    const { services, ...packageData } = data;
    return packageRepository.update(id, packageData, services);
  },

  async delete(id: number) {
    await this.findById(id);
    await packageRepository.delete(id);
  },
};
