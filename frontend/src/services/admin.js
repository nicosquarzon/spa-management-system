const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const endpoints = {
  patients: '/patients',
  professionals: '/professionals',
  appointments: '/appointments',
  payments: '/payments',
  packages: '/packages',
  packageBookings: '/package-bookings',
  specialties: '/specialties',
  services: '/services',
  groups: '/permission-groups',
}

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

export async function loadAdminResources(token) {
  const [patients, professionals, appointments, payments, packages, packageBookings, specialties, services, groups] =
    await Promise.all(Object.entries(endpoints).map(([, endpoint]) => request(endpoint, token)))

  return {
    patients,
    professionals,
    appointments,
    payments,
    packages,
    packageBookings,
    specialties,
    services,
    groups,
  }
}

export function saveAdminRecord(token, entity, id, data) {
  const endpoint = endpoints[entity]
  return request(id === null ? endpoint : `${endpoint}/${id}`, token, {
    method: id === null ? 'POST' : 'PUT',
    body: JSON.stringify(data),
  })
}

export function deleteAdminRecord(token, entity, id) {
  return request(`${endpoints[entity]}/${id}`, token, { method: 'DELETE' })
}
