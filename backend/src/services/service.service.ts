import { HttpError } from '../lib/http-error.js';
import { serviceRepository } from '../repositories/service.repository.js';
import type { CreateServiceInput, UpdateServiceInput } from '../types/service.types.js';

const validateAdvance = (
  requiresAdvance: boolean,
  advanceAmount: number | null | undefined,
  currentPrice: number,
) => {
  if (requiresAdvance && (!advanceAmount || advanceAmount <= 0)) {
    throw new HttpError(400, 'El importe de la seña debe ser mayor que cero');
  }
  if (requiresAdvance && advanceAmount !== undefined && advanceAmount !== null && advanceAmount > currentPrice) {
    throw new HttpError(400, 'La seña no puede superar el precio del servicio');
  }
};

export const serviceService = {
  async findAll(access: { professionalId?: number; patient?: boolean } = {}) {
    if (access.professionalId !== undefined) {
      const professional = await serviceRepository.findProfessional(access.professionalId);
      if (!professional?.specialty_id) {
        throw new HttpError(403, 'Tu perfil profesional no tiene una especialidad asignada');
      }

      const services = await serviceRepository.findAllForSpecialty(professional.specialty_id);
      return services.map(({ professionals, ...service }) => ({
        ...service,
        is_assigned: professionals.some(
          ({ professional_id }) => professional_id === access.professionalId,
        ),
      }));
    }

    if (!access.patient) return serviceRepository.findAll();

    const services = await serviceRepository.findAllBookable();
    return services
      .filter(({ professionals, specialty_id }) => (
        professionals.some(({ professional }) => (
          professional.specialty_id === specialty_id &&
          professional.user?.active &&
          professional.user.group.active
        ))
      ))
      .map(({ professionals, ...service }) => service);
  },

  async findById(
    id: number,
    access: { professionalId?: number; patient?: boolean } = {},
  ) {
    let service;

    if (access.professionalId !== undefined) {
      const professional = await serviceRepository.findProfessional(access.professionalId);
      if (!professional?.specialty_id) {
        throw new HttpError(403, 'Tu perfil profesional no tiene una especialidad asignada');
      }
      service = await serviceRepository.findByIdForSpecialty(id, professional.specialty_id);
    } else if (access.patient) {
      const bookableServices = await this.findAll({ patient: true });
      service = bookableServices.find((item) => item.service_id === id) ?? null;
    } else {
      service = await serviceRepository.findById(id);
    }

    if (!service) {
      throw new HttpError(404, 'Servicio no encontrado');
    }

    return service;
  },

  async create(data: CreateServiceInput, professionalId?: number) {
    validateAdvance(data.requiere_advance, data.advance_amount, data.current_price);
    const serviceData = {
      ...data,
      advance_amount: data.requiere_advance ? data.advance_amount ?? null : null,
    };

    if (professionalId === undefined) {
      return serviceRepository.create(serviceData);
    }

    const professional = await serviceRepository.findProfessional(professionalId);
    if (!professional?.specialty_id || professional.specialty_id !== data.specialty_id) {
      throw new HttpError(403, 'Solo puedes crear servicios de tu especialidad');
    }

    return serviceRepository.createForProfessional(serviceData, professionalId);
  },

  async update(id: number, data: UpdateServiceInput, professionalId?: number) {
    const existing = await this.findById(id, professionalId === undefined ? {} : { professionalId });
    const requiresAdvance = data.requiere_advance ?? existing.requiere_advance;
    const currentPrice = data.current_price ?? existing.current_price.toNumber();
    const advanceAmount =
      data.advance_amount === undefined
        ? existing.advance_amount?.toNumber() ?? null
        : data.advance_amount;

    validateAdvance(requiresAdvance, advanceAmount, currentPrice);
    const serviceData = {
      ...data,
      ...(data.requiere_advance === false ? { advance_amount: null } : {}),
    };

    if (professionalId === undefined) {
      return serviceRepository.update(id, serviceData);
    }

    const professional = await serviceRepository.findProfessional(professionalId);
    if (!professional?.specialty_id || (
      data.specialty_id !== undefined &&
      data.specialty_id !== professional.specialty_id
    )) {
      throw new HttpError(403, 'Solo puedes modificar servicios de tu especialidad');
    }

    return serviceRepository.updateForProfessional(id, serviceData, professionalId);
  },

  async delete(id: number, professionalId?: number) {
    await this.findById(id, professionalId === undefined ? {} : { professionalId });
    if (professionalId === undefined) {
      await serviceRepository.delete(id);
    } else {
      await serviceRepository.deleteForProfessional(id, professionalId);
    }
  },

  async assignToProfessional(serviceId: number, professionalId: number) {
    await this.findById(serviceId, { professionalId });
    await serviceRepository.assignProfessional(professionalId, serviceId);
  },

  async unassignFromProfessional(serviceId: number, professionalId: number) {
    await this.findById(serviceId, { professionalId });
    const result = await serviceRepository.unassignProfessional(professionalId, serviceId);
    if (result.count === 0) {
      throw new HttpError(404, 'No estabas asignado a este servicio');
    }
  },

  async findProfessionalsForService(serviceId: number, access: {
    professionalId?: number;
    patient?: boolean;
  } = {}) {
    await this.findById(serviceId, access);
    const professionals = await serviceRepository.findProfessionalsForService(serviceId);
    return professionals ?? [];
  },

  async ensureProfessionalAssignment(professionalId: number, serviceId: number) {
    const assignment = await serviceRepository.isAssigned(professionalId, serviceId);
    if (
      !assignment ||
      assignment.professional.specialty_id !== assignment.service.specialty_id
    ) {
      throw new HttpError(403, 'No estás asignado a este servicio');
    }
  },
};
