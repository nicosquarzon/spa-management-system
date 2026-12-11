import { createHash } from 'node:crypto';
import { HttpError } from './http-error.js';

const imageDataPattern = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const maxImageBytes = 3 * 1024 * 1024;

const uploadImage = async (imageData: string, folder: string) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new HttpError(503, 'La carga de imágenes no está configurada');
  }

  const imageMatch = imageData.match(imageDataPattern);

  if (!imageMatch) {
    throw new HttpError(400, 'La imagen debe ser JPG, PNG o WebP');
  }

  const imageBytes = Buffer.from(imageMatch[2], 'base64');

  if (imageBytes.length > maxImageBytes) {
    throw new HttpError(413, 'La imagen debe pesar menos de 3 MB');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');
  const formData = new URLSearchParams({
    api_key: apiKey,
    file: imageData,
    folder,
    signature,
    timestamp: String(timestamp),
  });
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    },
  );

  if (!response.ok) {
    throw new HttpError(502, 'Cloudinary no pudo guardar la imagen');
  }

  const result: unknown = await response.json();

  if (
    typeof result !== 'object' ||
    result === null ||
    !('secure_url' in result) ||
    typeof result.secure_url !== 'string'
  ) {
    throw new HttpError(502, 'Cloudinary devolvió una respuesta inválida');
  }

  return result.secure_url;
};

export const uploadPackageImage = (imageData: string) =>
  uploadImage(imageData, 'essence/packages');

export const uploadSpecialtyImage = (imageData: string) =>
  uploadImage(imageData, 'essence/specialties');
