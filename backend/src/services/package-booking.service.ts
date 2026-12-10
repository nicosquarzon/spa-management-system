import { HttpError } from '../lib/http-error.js';
import { packageBookingRepository } from '../repositories/package-booking.repository.js';
import { personRepository } from '../repositories/person.repository.js';
import type {
  CreatePackageBookingInput,
  UpdatePackageBookingInput,
} from '../types/package-booking.types.js';

const requirePatient = async (patientId: number) => {
  const patient = await personRepository.findById(patientId, 'patient');

  if (!patient) {
    throw new HttpError(400, 'El ID indicado no corresponde a un paciente');
  }
};

const requirePackageTerms = async (packageId: number) => {
  const packageTerms = await packageBookingRepository.findPackageTerms(packageId);

  if (!packageTerms) {
    throw new HttpError(404, 'Paquete no encontrado');
  }

  return packageTerms;
};

export const packageBookingService = {
  findAll() {
    return packageBookingRepository.findAll();
  },

  findActiveForPatient(patientId: number) {
    return packageBookingRepository.findActiveForPatient(patientId);
  },

  async findById(id: number) {
    const booking = await packageBookingRepository.findById(id);

    if (!booking) {
      throw new HttpError(404, 'Reserva de paquete no encontrada');
    }

    return booking;
  },

  async create(data: CreatePackageBookingInput) {
    await requirePatient(data.patient_id);
    const packageTerms = await requirePackageTerms(data.package_id);

    if (packageTerms.session_count < 1) {
      throw new HttpError(409, 'El paquete no tiene turnos disponibles para reservar');
    }

    return packageBookingRepository.create(data, packageTerms);
  },

  async update(id: number, data: UpdatePackageBookingInput) {
    await this.findById(id);

    if (data.patient_id !== undefined) {
      await requirePatient(data.patient_id);
    }

    const packageTerms =
      data.package_id === undefined ? undefined : await requirePackageTerms(data.package_id);

    return packageBookingRepository.update(id, data, packageTerms);
  },

  async delete(id: number) {
    await this.findById(id);
    await packageBookingRepository.delete(id);
  },
};
