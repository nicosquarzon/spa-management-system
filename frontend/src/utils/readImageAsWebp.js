export const readImageAsWebp = (file) => new Promise((resolve, reject) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    reject(new Error('Elegí una imagen JPG, PNG o WebP.'))
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    reject(new Error('La imagen original debe pesar menos de 10 MB.'))
    return
  }

  const objectUrl = URL.createObjectURL(file)
  const image = new Image()
  image.onload = () => {
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')

    if (!context) {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('El navegador no pudo procesar la imagen.'))
      return
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    URL.revokeObjectURL(objectUrl)
    const imageData = canvas.toDataURL('image/webp', 0.84)

    if (imageData.length > 4_000_000) {
      reject(new Error('La imagen optimizada sigue siendo demasiado pesada. Elegí otra imagen.'))
      return
    }

    resolve(imageData)
  }
  image.onerror = () => {
    URL.revokeObjectURL(objectUrl)
    reject(new Error('No se pudo leer la imagen seleccionada.'))
  }
  image.src = objectUrl
})
