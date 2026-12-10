import { HttpError } from '../lib/http-error.js';
import { permissionRepository } from '../repositories/permission.repository.js';

export const permissionService = {
  findAll() {
    return permissionRepository.findAll();
  },

  async findById(id: number) {
    const permission = await permissionRepository.findById(id);

    if (!permission) {
      throw new HttpError(404, 'Permiso no encontrado');
    }

    return permission;
  },
};
