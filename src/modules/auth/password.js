import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const SCRYPT_COST = 16384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;
const KEY_LENGTH = 64;

export function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 12 && password.length <= 256;
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH, {
    N: SCRYPT_COST,
    r: SCRYPT_BLOCK_SIZE,
    p: SCRYPT_PARALLELIZATION,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${SCRYPT_COST}$${SCRYPT_BLOCK_SIZE}$${SCRYPT_PARALLELIZATION}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export async function verifyPassword(password, encodedHash) {
  if (
    typeof password !== 'string' ||
    password.length > 256 ||
    typeof encodedHash !== 'string'
  ) {
    return false;
  }
  const [algorithm, cost, blockSize, parallelization, saltText, hashText, extra] =
    encodedHash.split('$');
  if (
    algorithm !== 'scrypt' ||
    Number(cost) !== SCRYPT_COST ||
    Number(blockSize) !== SCRYPT_BLOCK_SIZE ||
    Number(parallelization) !== SCRYPT_PARALLELIZATION ||
    !saltText ||
    !hashText ||
    extra !== undefined
  ) {
    return false;
  }

  const salt = Buffer.from(saltText, 'base64url');
  const expectedHash = Buffer.from(hashText, 'base64url');
  if (salt.length !== 16 || expectedHash.length !== KEY_LENGTH) return false;

  const actualHash = await scrypt(password, salt, expectedHash.length, {
    N: SCRYPT_COST,
    r: SCRYPT_BLOCK_SIZE,
    p: SCRYPT_PARALLELIZATION,
    maxmem: 64 * 1024 * 1024,
  });
  return timingSafeEqual(actualHash, expectedHash);
}
