import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, isValidPassword, verifyPassword } from './password.js';

test('password policy requires 12–256 characters', () => {
  assert.equal(isValidPassword('short'), false);
  assert.equal(isValidPassword('a'.repeat(12)), true);
  assert.equal(isValidPassword('a'.repeat(257)), false);
  assert.equal(isValidPassword(null), false);
});

test('password hashes are salted and verify only the matching password', async () => {
  const firstHash = await hashPassword('correct horse battery staple');
  const secondHash = await hashPassword('correct horse battery staple');

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword('correct horse battery staple', firstHash), true);
  assert.equal(await verifyPassword('incorrect password', firstHash), false);
});

test('malformed or unsupported password hashes are rejected', async () => {
  assert.equal(await verifyPassword('any password', 'plain-text-secret'), false);
  assert.equal(await verifyPassword('any password', 'scrypt$999$8$1$salt$hash'), false);
});
