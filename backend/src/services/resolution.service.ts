import { HttpError } from '../lib/http-error.js';
import { resolutionRepository } from '../repositories/resolution.repository.js';
import type { CreateResolutionInput, UpdateResolutionInput } from '../types/resolution.types.js';

export const resolutionService = {
  findAll() {
    return resolutionRepository.findAll();
  },

  async findById(appointment_id: number) {
    const resolution = await resolutionRepository.findById(appointment_id);

    if (!resolution) {
      throw new HttpError(404, 'Resolución del turno no encontrada');
    }

    return resolution;
  },

  async create(data: CreateResolutionInput) {
    const appointment = await resolutionRepository.appointmentExists(data.appointment_id);

    if (!appointment) {
      throw new HttpError(404, 'Turno no encontrado');
    }

    return resolutionRepository.create(data);
  },

  async update(appointment_id: number, data: UpdateResolutionInput) {
    await this.findById(appointment_id);
    return resolutionRepository.update(appointment_id, data);
  },

  async delete(appointment_id: number) {
    await this.findById(appointment_id);
    await resolutionRepository.delete(appointment_id);
  },
};
