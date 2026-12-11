import { HttpError } from '../lib/http-error.js';
import { appointmentRepository } from '../repositories/appointment.repository.js';
import { serviceService } from './service.service.js';
import type {
  CreateAppointmentInput,
  CreatePatientAppointmentInput,
  UpdateAppointmentInput,
} from '../types/appointment.types.js';
import type { appointmentSearchSchema } from '../schemas/appointment.schema.js';
import type { z } from 'zod';

const ensurePersonType = async (id: number, person_type: 'patient' | 'professional') => {
  const person = await appointmentRepository.personHasType(id, person_type);

  if (!person) {
    const label = person_type === 'patient' ? 'paciente' : 'profesional';
    throw new HttpError(400, `El ID indicado no corresponde a un ${label}`);
  }
};

export const appointmentService = {
  findAll(
    scope: { patientId?: number; professionalId?: number } = {},
    filters: z.infer<typeof appointmentSearchSchema> = {},
  ) {
    return appointmentRepository.findAll(scope, filters);
  },

  async findById(
    id: number,
    scope: { patientId?: number; professionalId?: number } = {},
  ) {
    const appointment = await appointmentRepository.findById(id, scope);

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
    await serviceService.ensureProfessionalAssignment(data.professional_id, data.service_id);

    return appointmentRepository.createPatientBooking({
      datetime: data.datetime,
      patient_id: patientId,
      professional_id: data.professional_id,
      service_id: data.service_id,
      notes: data.notes ?? null,
      agreed_price: service.current_price.toNumber(),
    });
  },

  async update(
    id: number,
    data: UpdateAppointmentInput,
    scope: { patientId?: number; professionalId?: number } = {},
  ) {
    const existing = await this.findById(id, scope);

    if (scope.patientId !== undefined) {
      if (Object.keys(data).some((key) => key !== 'status') || data.status !== 'CANCELLED') {
        throw new HttpError(403, 'Solo puedes cancelar tus propios turnos');
      }
      if (existing.status === 'CANCELLED' || existing.status === 'COMPLETED') {
        throw new HttpError(409, 'Este turno ya no se puede cancelar');
      }
      if (existing.payments.some((payment) => payment.status !== 'APPROVED')) {
        throw new HttpError(409, 'No puedes cancelar un turno mientras el pago esté pendiente');
      }
    }

    const professionalId = data.professional_id ?? existing.professional_id;
    const nextPatientId = data.patient_id === undefined ? existing.patient_id : data.patient_id;
    const nextServiceId = data.service_id === undefined ? existing.service_id : data.service_id;

    await ensurePersonType(professionalId, 'professional');

    if (nextPatientId !== null) {
      await ensurePersonType(nextPatientId, 'patient');
    }

    if (data.end_datetime && data.datetime && data.end_datetime <= data.datetime) {
      throw new HttpError(400, 'La finalización debe ser posterior al inicio');
    }

    if (nextServiceId !== null) {
      const service = await appointmentRepository.findServicePrice(nextServiceId);

      if (!service) {
        throw new HttpError(404, 'Servicio no encontrado');
      }
    }

    return appointmentRepository.update(id, data, scope);
  },

  async delete(id: number, scope: { professionalId?: number } = {}) {
    await this.findById(id, scope);
    await appointmentRepository.delete(id, scope);
  },
};
