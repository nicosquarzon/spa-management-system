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

const queryString = (filters) => {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      params.set(key, String(value))
    }
  })
  return params.toString()
}

export function loadOwnAppointments(token, filters = {}) {
  const query = queryString(filters)
  return request(`/appointments/mine${query ? `?${query}` : ''}`, token)
}

export function loadOwnAvailability(token, from, to) {
  const query = queryString({ from: from.toISOString(), to: to.toISOString() })
  return request(`/professional-availability/mine?${query}`, token)
}

export function createAvailability(token, data) {
  return request('/professional-availability', token, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function deleteAvailability(token, id) {
  return request(`/professional-availability/${id}`, token, { method: 'DELETE' })
}

export function loadServices(token) {
  return request('/services', token)
}

export function loadSpecialties(token) {
  return request('/specialties', token)
}

export function loadProfessionalProfile(token) {
  return request('/professionals/me', token)
}

export function assignServiceToSelf(token, serviceId) {
  return request(`/services/${serviceId}/assignments/me`, token, { method: 'POST' })
}

export function unassignServiceFromSelf(token, serviceId) {
  return request(`/services/${serviceId}/assignments/me`, token, { method: 'DELETE' })
}

export function createService(token, data) {
  return request('/services', token, { method: 'POST', body: JSON.stringify(data) })
}

export function updateService(token, id, data) {
  return request(`/services/${id}`, token, { method: 'PUT', body: JSON.stringify(data) })
}

export function deleteService(token, id) {
  return request(`/services/${id}`, token, { method: 'DELETE' })
}

export function loadPackages(token) {
  return request('/packages', token)
}

export function createPackage(token, data) {
  return request('/packages', token, { method: 'POST', body: JSON.stringify(data) })
}

export function updatePackage(token, id, data) {
  return request(`/packages/${id}`, token, { method: 'PUT', body: JSON.stringify(data) })
}

export function deletePackage(token, id) {
  return request(`/packages/${id}`, token, { method: 'DELETE' })
}
