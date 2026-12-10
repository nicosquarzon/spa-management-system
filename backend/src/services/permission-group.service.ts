import { HttpError } from '../lib/http-error.js';
import { permissionGroupRepository } from '../repositories/permission-group.repository.js';

export const permissionGroupService = {
  findAll() {
    return permissionGroupRepository.findAll();
  },

  async findById(id: number) {
    const permissionGroup = await permissionGroupRepository.findById(id);

    if (!permissionGroup) {
      throw new HttpError(404, 'Grupo de permisos no encontrado');
    }

    return permissionGroup;
  },
};
