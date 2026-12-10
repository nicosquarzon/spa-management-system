import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

const deriveKey = (password: string, salt: Buffer, keyLength: number) =>
  new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, keyLength, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  const derivedKey = await deriveKey(password, salt, 64);

  return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
};

export const verifyPassword = async (password: string, storedHash: string) => {
  const [algorithm, saltHex, keyHex, ...extra] = storedHash.split('$');

  if (
    algorithm !== 'scrypt' ||
    saltHex === undefined ||
    keyHex === undefined ||
    extra.length > 0 ||
    !/^[0-9a-f]{32}$/i.test(saltHex) ||
    !/^[0-9a-f]{128}$/i.test(keyHex)
  ) {
    return false;
  }

  const salt = Buffer.from(saltHex, 'hex');
  const expectedKey = Buffer.from(keyHex, 'hex');
  const actualKey = await deriveKey(password, salt, expectedKey.length);

  return timingSafeEqual(actualKey, expectedKey);
};
