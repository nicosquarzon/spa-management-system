const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export async function loadPublicCatalog() {
  const response = await fetch(`${apiUrl}/public/catalog`)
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
    throw new Error(result.error || 'No se pudo cargar el catálogo de especialidades.')
  }

  return result
}
