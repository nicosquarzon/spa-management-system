const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function postAuth(path, body) {
  const response = await fetch(`${apiUrl}/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  let result

  try {
    result = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('El servidor devolvió una respuesta inválida.', { cause: error })
    }

    throw error
  }

  if (
    response.status === 409 &&
    result.code === 'GOOGLE_REGISTRATION_REQUIRED' &&
    result.profile
  ) {
    return {
      registrationRequired: true,
      profile: result.profile,
    }
  }

  if (!response.ok) {
    throw new Error(result.error || 'No se pudo completar la solicitud.')
  }

  if (!result.accessToken || !result.user) {
    throw new Error('El servidor devolvió una respuesta de inicio de sesión inválida.')
  }

  return result
}

export function loginWithPassword(username, password) {
  return postAuth('login', { username, password })
}

export function loginWithGoogle(credential) {
  return postAuth('google', { credential })
}

export function registerWithPassword(profile) {
  return postAuth('register', profile)
}

export function registerWithGoogle(credential, profile) {
  const { phone, document_number, address, birth_date } = profile
  return postAuth('google/register', {
    credential,
    phone,
    document_number,
    address,
    birth_date,
  })
}
