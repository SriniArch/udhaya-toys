import { describe, expect, it } from 'vitest';
import {
  constantTimeEqual,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken
} from '../worker/lib/crypto.js';

describe('Worker crypto utilities', () => {
  it('hashes and verifies passwords with PBKDF2-SHA256', async () => {
    const hash = await hashPassword('WoodToy#2026');
    expect(hash.startsWith('pbkdf2_sha256$100000$')).toBe(true);
    expect(await verifyPassword('WoodToy#2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword', hash)).toBe(false);
    expect(await verifyPassword('WoodToy#2026', 'invalid-hash')).toBe(false);
  });

  it('signs and verifies HMAC session tokens and rejects tampered tokens', async () => {
    const secret = 'test-session-secret-at-least-32-chars-long';
    const token = await signSessionToken({ sub: 1, role: 'ADMIN' }, secret, 3600);
    const payload = await verifySessionToken(token, secret);
    expect(payload).not.toBeNull();
    expect(payload.sub).toBe(1);
    expect(payload.role).toBe('ADMIN');

    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifySessionToken(tampered, secret)).toBeNull();
    expect(await verifySessionToken(token, 'different-secret-at-least-32-chars')).toBeNull();
  });

  it('rejects expired session tokens', async () => {
    const secret = 'test-session-secret-at-least-32-chars-long';
    const token = await signSessionToken({ sub: 1, role: 'ADMIN' }, secret, -10);
    expect(await verifySessionToken(token, secret)).toBeNull();
  });

  it('compares strings in constant time', () => {
    expect(constantTimeEqual('abc123', 'abc123')).toBe(true);
    expect(constantTimeEqual('abc123', 'abc124')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
  });
});
