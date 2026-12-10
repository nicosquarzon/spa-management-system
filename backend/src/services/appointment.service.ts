import { HttpError } from '../lib/http-error.js';
import { appointmentRepository } from '../repositories/appointment.repository.js';
import type {
  CreateAppointmentInput,
  CreatePatientAppointmentInput,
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
  findAll(patientId?: number) {
    return appointmentRepository.findAll(patientId);
  },

  async findById(id: number, patientId?: number) {
    const appointment = await appointmentRepository.findById(id, patientId);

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

  async createForPatient(patientId: number, data: CreatePatientAppointmentInput) {
    await ensurePersonType(patientId, 'patient');
    await ensurePersonType(data.professional_id, 'professional');

    if (data.datetime <= new Date()) {
      throw new HttpError(400, 'El turno debe ser en una fecha futura');
    }

    const service = await appointmentRepository.findServicePrice(data.service_id);

    if (!service) {
      throw new HttpError(404, 'Servicio no encontrado');
    }

    return appointmentRepository.create({
      ...data,
      patient_id: patientId,
      status: 'PENDING',
      agreed_price: service.current_price.toNumber(),
      package_booking_id: null,
    });
  },

  async update(id: number, data: UpdateAppointmentInput, patientId?: number) {
    const existing = await this.findById(id, patientId);

    if (patientId !== undefined && data.datetime !== undefined && data.datetime <= new Date()) {
      throw new HttpError(400, 'El turno debe ser en una fecha futura');
    }

    const professionalId = data.professional_id ?? existing.professional_id;
    const nextPatientId = data.patient_id === undefined ? existing.patient_id : data.patient_id;

    await ensurePersonType(professionalId, 'professional');

    if (nextPatientId !== null) {
      await ensurePersonType(nextPatientId, 'patient');
    }

    return appointmentRepository.update(id, data, patientId);
  },

  async delete(id: number) {
    await this.findById(id);
    await appointmentRepository.delete(id);
  },
};
