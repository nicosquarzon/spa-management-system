import { HttpError } from '../lib/http-error.js';
import { uploadPackageImage } from '../lib/cloudinary.js';
import { packageRepository } from '../repositories/package.repository.js';
import type { CreatePackageInput, UpdatePackageInput } from '../types/package.types.js';

const sessionCount = (services: { quantity: number }[]) =>
  services.reduce((total, service) => total + service.quantity, 0);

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

  async create(data: CreatePackageInput) {
    const { services, image_data, ...packageData } = data;
    const image_url = image_data ? await uploadPackageImage(image_data) : null;
    return packageRepository.create(
      {
        ...packageData,
        image_url,
        session_count: sessionCount(services),
      },
      services,
    );
  },

  async update(id: number, data: UpdatePackageInput) {
    await this.findById(id);

    const { services, image_data, ...packageData } = data;
    const updateData = {
      ...packageData,
      ...(services === undefined ? {} : { session_count: sessionCount(services) }),
      ...(image_data === undefined
        ? {}
        : {
            image_url: image_data === null ? null : await uploadPackageImage(image_data),
          }),
    };
    return packageRepository.update(id, updateData, services);
  },

  async delete(id: number) {
    await this.findById(id);
    await packageRepository.delete(id);
  },
};
