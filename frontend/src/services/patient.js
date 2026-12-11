const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function request(path, token, options = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) return null

  let result

  try {
    result = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('El servidor devolvió una respuesta inválida.', { cause: error })
    }

    throw error
  }

  if (!response.ok) {
    const requestError = new Error(result.error || 'No se pudo completar la solicitud.')
    requestError.status = response.status
    throw requestError
  }

  return result
}

export async function loadPatientDashboard(token) {
  const [patients, appointments, packages] = await Promise.all([
    request('/patients', token),
    request('/appointments', token),
    request('/package-bookings/mine', token),
  ])
  const profile = patients[0]

  if (!profile) {
    throw new Error('No se encontró un perfil de paciente para esta cuenta.')
  }

  return { profile, appointments, packages }
}

export function updatePatientProfile(token, patientId, profile) {
  return request(`/patients/${patientId}`, token, {
    method: 'PUT',
    body: JSON.stringify(profile),
  })
}

export function changePatientPassword(token, currentPassword, newPassword) {
  return request('/auth/change-password', token, {
    method: 'POST',
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  })
}

export async function loadBookingCatalog(token) {
  const [specialties, services, packages] = await Promise.all([
    request('/specialties', token),
    request('/services', token),
    request('/packages', token),
  ])
  return { specialties, services, packages }
}

export function loadServiceProfessionals(token, serviceId) {
  return request(`/services/${serviceId}/professionals`, token)
}

export function loadAvailableSlots(token, filters) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  })
  return request(`/appointments/available?${params.toString()}`, token)
}

export function startAppointmentCheckout(token, data) {
  return request('/payments/checkout/appointment', token, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function startPackageCheckout(token, packageId) {
  return request('/payments/checkout/package', token, {
    method: 'POST',
    body: JSON.stringify({ package_id: packageId }),
  })
}
