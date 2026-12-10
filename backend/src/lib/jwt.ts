import 'dotenv/config';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import { HttpError } from './http-error.js';

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET must be set to a value of at least 32 bytes');
}

const issuer = 'essence-beauty-relax-api';
const audience = 'essence-beauty-relax-client';

export const accessTokenLifetimeSeconds = 60 * 60;

export const signAccessToken = (userId: number) =>
  jwt.sign({}, jwtSecret, {
    algorithm: 'HS256',
    subject: String(userId),
    issuer,
    audience,
    expiresIn: accessTokenLifetimeSeconds,
  });

export const verifyAccessToken = (token: string) => {
  let payload: string | jwt.JwtPayload;

  try {
    payload = jwt.verify(token, jwtSecret, {
      algorithms: ['HS256'],
      issuer,
      audience,
    });
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      throw new HttpError(401, 'Token inválido o expirado');
    }

    throw error;
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    throw new HttpError(401, 'Token inválido');
  }

  const userId = Number(payload.sub);

  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new HttpError(401, 'Token inválido');
  }

  return userId;
};
