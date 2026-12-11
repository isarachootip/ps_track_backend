import { describe, expect, it } from 'vitest';
import {
  generateOtpCode,
  hashSecret,
  normalizeGmail,
  resolveUserRole,
  verifySecretHash,
} from '../src/domain/auth-rules.js';

describe('auth-rules', () => {
  it('normalizes valid @gmail.com addresses to lowercase', () => {
    expect(normalizeGmail('  Alice.Dev@Gmail.COM ')).toBe('alice.dev@gmail.com');
  });

  it('rejects non-gmail domains', () => {
    expect(() => normalizeGmail('alice@outlook.com')).toThrow(/gmail\.com/);
    expect(() => normalizeGmail('alice@gmail.co.th')).toThrow(/gmail\.com/);
    expect(() => normalizeGmail('not-an-email')).toThrow(/gmail\.com/);
  });

  it('generates 6-digit numeric OTP codes', () => {
    for (let i = 0; i < 20; i += 1) {
      const code = generateOtpCode();
      expect(code).toMatch(/^\d{6}$/);
    }
  });

  it('verifies HMAC secret hashes safely', () => {
    const pepper = 'test-pepper-secret-value';
    const hash = hashSecret('123456', pepper);
    expect(verifySecretHash('123456', hash, pepper)).toBe(true);
    expect(verifySecretHash('654321', hash, pepper)).toBe(false);
    expect(verifySecretHash('123456', hash, 'wrong-pepper')).toBe(false);
  });

  it('resolves ADMIN role for configured admin emails only', () => {
    const admins = new Set(['boss@gmail.com']);
    expect(resolveUserRole('boss@gmail.com', admins)).toBe('ADMIN');
    expect(resolveUserRole('staff@gmail.com', admins)).toBe('USER');
  });
});
