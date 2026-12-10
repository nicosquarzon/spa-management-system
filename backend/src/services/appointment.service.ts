import { HttpError } from '../lib/http-error.js';
import { appointmentRepository } from '../repositories/appointment.repository.js';
import type {
  CreateAppointmentInput,
  UpdateAppointmentInput,
} from '../types/appointment.types.js';

const ensurePersonType = async (id: number, person_type: 'patient' | 'professional') => {
  const person = await appointmentRepository.personHasType(id, person_type);

  if (!person) {
    const label = person_type === 'patient' ? 'paciente' : 'profesional';
    throw new HttpError(400, `El ID indicado no corresponde a un ${label}`);
  }
};

export const appointmentService = {
  findAll() {
    return appointmentRepository.findAll();
  },

  async findById(id: number) {
    const appointment = await appointmentRepository.findById(id);

    if (!appointment) {
      throw new HttpError(404, 'Turno no encontrado');
    }

    return appointment;
  },

  async create(data: CreateAppointmentInput) {
    await ensurePersonType(data.professional_id, 'professional');

    if (data.patient_id !== undefined && data.patient_id !== null) {
      await ensurePersonType(data.patient_id, 'patient');
    }

    return appointmentRepository.create(data);
  },

  async update(id: number, data: UpdateAppointmentInput) {
    const existing = await this.findById(id);
    const professionalId = data.professional_id ?? existing.professional_id;
    const patientId = data.patient_id === undefined ? existing.patient_id : data.patient_id;

    await ensurePersonType(professionalId, 'professional');

    if (patientId !== null) {
      await ensurePersonType(patientId, 'patient');
    }

    return appointmentRepository.update(id, data);
  },

  async delete(id: number) {
    await this.findById(id);
    await appointmentRepository.delete(id);
  },
};
