import { availableStartTimes } from '../lib/availability.js';
import { HttpError } from '../lib/http-error.js';
import { professionalAvailabilityRepository } from '../repositories/professional-availability.repository.js';
import { serviceService } from './service.service.js';

const maximumSearchRangeMs = 93 * 24 * 60 * 60 * 1000;

const validateSearchRange = (from: Date, to: Date) => {
  if (to.getTime() - from.getTime() > maximumSearchRangeMs) {
    throw new HttpError(400, 'El rango de búsqueda no puede superar los 93 días');
  }
};

export const professionalAvailabilityService = {
  async findMine(professionalId: number, from: Date, to: Date) {
    validateSearchRange(from, to);
    return professionalAvailabilityRepository.findForProfessional(professionalId, from, to);
  },

  async create(
    professionalId: number,
    data: { starts_at: Date; ends_at: Date; service_id?: number | null },
  ) {
    if (data.starts_at <= new Date()) {
      throw new HttpError(400, 'La disponibilidad debe comenzar en el futuro');
    }

    if (data.service_id !== undefined && data.service_id !== null) {
      const service = await professionalAvailabilityRepository.findServices(data.service_id);

      if (!service.length) {
        throw new HttpError(404, 'Servicio no encontrado');
      }

      await serviceService.ensureProfessionalAssignment(professionalId, data.service_id);
    }

    const availability = await professionalAvailabilityRepository.create(professionalId, data);

    if (!availability) {
      throw new HttpError(409, 'El rango se superpone con otra disponibilidad');
    }

    return availability;
  },

  async delete(professionalId: number, availabilityId: number) {
    const result = await professionalAvailabilityRepository.deleteOwned(
      professionalId,
      availabilityId,
    );

    if (result.count === 0) {
      throw new HttpError(404, 'Rango de disponibilidad no encontrado');
    }
  },

  async findAvailableSlots(filters: {
    from: Date;
    to: Date;
    service_id?: number;
    professional_id?: number;
  }) {
    validateSearchRange(filters.from, filters.to);
    const now = new Date();

    const services = await professionalAvailabilityRepository.findServices(filters.service_id);

    if (filters.service_id !== undefined && services.length === 0) {
      throw new HttpError(404, 'Servicio no encontrado');
    }

    const windows = await professionalAvailabilityRepository.findForBooking(
      filters.professional_id,
      filters.service_id,
      filters.from,
      filters.to,
    );
    const professionalIds = [...new Set(windows.map(({ professional_id }) => professional_id))];

    if (professionalIds.length === 0) {
      return [];
    }

    const appointments = await professionalAvailabilityRepository.findAppointments(
      professionalIds,
      filters.from,
      filters.to,
    );
    const occupiedByProfessional = new Map<number, { startsAt: Date; endsAt: Date }[]>();

    appointments.forEach((appointment) => {
      const durationMinutes = appointment.service?.duration_minutes ?? 30;
      const endsAt =
        appointment.end_datetime ??
        new Date(appointment.datetime.getTime() + durationMinutes * 60_000);
      const occupied = occupiedByProfessional.get(appointment.professional_id) ?? [];
      occupied.push({ startsAt: appointment.datetime, endsAt });
      occupiedByProfessional.set(appointment.professional_id, occupied);
    });

    return windows.flatMap((window) => {
      const matchingServices = services.filter(
        (service) => (
          (window.service_id === null || service.service_id === window.service_id) &&
          service.specialty_id === window.professional.specialty_id &&
          window.professional.professional_services.some(
            ({ service_id }) => service_id === service.service_id,
          )
        ),
      );
      const occupied = occupiedByProfessional.get(window.professional_id) ?? [];

      return matchingServices.flatMap((service) =>
        availableStartTimes(
          { startsAt: window.starts_at, endsAt: window.ends_at },
          service.duration_minutes,
          occupied,
        )
          .filter((datetime) => (
            datetime > now && datetime >= filters.from && datetime <= filters.to
          ))
          .map((datetime) => ({
            datetime,
            end_datetime: new Date(datetime.getTime() + service.duration_minutes * 60_000),
            professional_id: window.professional_id,
            professional: {
              person_id: window.professional.person_id,
              first_name: window.professional.first_name,
              last_name: window.professional.last_name,
            },
            service_id: service.service_id,
            service_name: service.name,
            duration_minutes: service.duration_minutes,
          })),
      );
    });
  },
};
