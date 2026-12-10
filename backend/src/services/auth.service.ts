import { HttpError } from '../lib/http-error.js';
import { accessTokenLifetimeSeconds, signAccessToken } from '../lib/jwt.js';
import { verifyPassword } from '../lib/password.js';
import { authRepository } from '../repositories/auth.repository.js';

export const authService = {
  async login(username: string, password: string) {
    const user = await authRepository.findForLogin(username);
    const passwordMatches = user ? await verifyPassword(password, user.password) : false;

    if (!user || !user.active || !user.group.active || !passwordMatches) {
      throw new HttpError(401, 'Usuario o contraseña incorrectos');
    }

    return {
      accessToken: signAccessToken(user.user_id),
      tokenType: 'Bearer',
      expiresIn: accessTokenLifetimeSeconds,
      user: {
        user_id: user.user_id,
        username: user.username,
        group_id: user.group_id,
      },
    };
  },
};
