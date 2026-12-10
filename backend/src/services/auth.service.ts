import { randomBytes } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { HttpError } from '../lib/http-error.js';
import { accessTokenLifetimeSeconds, signAccessToken } from '../lib/jwt.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { authRepository } from '../repositories/auth.repository.js';
import type { z } from 'zod';
import type {
  changePasswordSchema,
  googleRegisterSchema,
  registerSchema,
} from '../schemas/auth.schema.js';

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client(googleClientId);

const createSession = (user: {
  user_id: number;
  username: string;
  group_id: number;
  group: { name: string };
  person?: {
    person_type: string;
    first_name: string;
    last_name: string;
  } | null;
}) => {
  const displayName = [user.person?.first_name, user.person?.last_name]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    accessToken: signAccessToken(user.user_id),
    tokenType: 'Bearer',
    expiresIn: accessTokenLifetimeSeconds,
    user: {
      user_id: user.user_id,
      username: user.username,
      displayName: displayName || user.username,
      group_id: user.group_id,
      person_type: user.person?.person_type ?? null,
      group_name: user.group.name,
    },
  };
};

const invalidGoogleAccount = () =>
  new HttpError(401, 'No se encontró una cuenta activa vinculada a este email de Google');

const verifyGoogleCredential = async (credential: string) => {
  if (!googleClientId) {
    throw new HttpError(503, 'El inicio de sesión con Google no está configurado');
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new HttpError(401, 'La credencial de Google no es válida');
  }

  if (!payload?.email || payload.email_verified !== true) {
    throw new HttpError(401, 'Google debe proporcionar un email verificado');
  }

  const [firstName, ...lastNameParts] = (payload.name ?? '').trim().split(/\s+/);
  const profile = {
    first_name: payload.given_name?.trim() || firstName || '',
    last_name: payload.family_name?.trim() || lastNameParts.join(' '),
    email: payload.email.trim().toLowerCase(),
    google_sub: payload.sub,
  };

  if (!profile.first_name || !profile.last_name || !profile.google_sub) {
    throw new HttpError(401, 'Google no proporcionó los datos de perfil necesarios');
  }

  return profile;
};

export const authService = {
  async login(username: string, password: string) {
    const user = await authRepository.findForLogin(username);
    const passwordMatches = user ? await verifyPassword(password, user.password) : false;

    if (!user || !user.active || !user.group.active || !passwordMatches) {
      throw new HttpError(401, 'Usuario o contraseña incorrectos');
    }

    return createSession(user);
  },

  async changePassword(
    userId: number,
    data: z.infer<typeof changePasswordSchema>,
  ) {
    const user = await authRepository.findPasswordByUserId(userId);

    if (!user || !(await verifyPassword(data.current_password, user.password))) {
      throw new HttpError(400, 'La contraseña actual no es correcta');
    }

    if (data.current_password === data.new_password) {
      throw new HttpError(400, 'La nueva contraseña debe ser diferente');
    }

    await authRepository.updatePassword(userId, await hashPassword(data.new_password));
  },

  async loginWithGoogle(credential: string) {
    const profile = await verifyGoogleCredential(credential);
    const user = await authRepository.findForGoogleSubject(profile.google_sub);

    if (user) {
      if (
        !user.active ||
        !user.group.active ||
        user.group.name !== 'Patient' ||
        user.person?.person_type !== 'patient'
      ) {
        throw invalidGoogleAccount();
      }

      return createSession(user);
    }

    if (await authRepository.personEmailExists(profile.email)) {
      throw new HttpError(
        409,
        'Este email ya está asociado a una cuenta. Iniciá sesión con usuario y contraseña.',
      );
    }

    return {
      registrationRequired: true as const,
      profile,
    };
  },

  async register(data: z.infer<typeof registerSchema>) {
    const user = await authRepository.createPatientAccount({
      ...data,
      password: await hashPassword(data.password),
    });

    return createSession(user);
  },

  async registerWithGoogle(data: z.infer<typeof googleRegisterSchema>) {
    const profile = await verifyGoogleCredential(data.credential);
    const user = await authRepository.createPatientAccount({
      ...profile,
      phone: data.phone,
      document_number: data.document_number,
      address: data.address,
      birth_date: data.birth_date,
      username: profile.email,
      google_sub: profile.google_sub,
      password: await hashPassword(randomBytes(32).toString('base64url')),
    });

    return createSession(user);
  },
};
