import { HttpError } from '../lib/http-error.js';
import { hashPassword } from '../lib/password.js';
import { userRepository } from '../repositories/user.repository.js';
import type { CreateUserInput, UpdateUserInput } from '../types/user.types.js';

export const userService = {
  findAll() {
    return userRepository.findAll();
  },

  async findById(id: number) {
    const user = await userRepository.findById(id);

    if (!user) {
      throw new HttpError(404, 'Usuario no encontrado');
    }

    return user;
  },

  async create(data: CreateUserInput) {
    return userRepository.create({
      ...data,
      password: await hashPassword(data.password),
    });
  },

  async update(id: number, data: UpdateUserInput) {
    await this.findById(id);

    const { password, ...userData } = data;
    return userRepository.update(id, {
      ...userData,
      ...(password === undefined ? {} : { password: await hashPassword(password) }),
    });
  },

  async delete(id: number) {
    await this.findById(id);
    await userRepository.delete(id);
  },
};
