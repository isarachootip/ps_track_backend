import crypto from 'node:crypto';
import { AppError } from './errors.js';

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const GMAIL_REGEX = /^[a-z0-9._%+-]+@gmail\.com$/;

export function normalizeGmail(rawEmail: string): string {
  const email = rawEmail.trim().toLowerCase();
  if (!GMAIL_REGEX.test(email)) {
    throw new AppError(400, 'INVALID_GMAIL', 'กรุณาใช้อีเมล @gmail.com เท่านั้น');
  }
  return email;
}

export function generateOtpCode(): string {
  const value = crypto.randomInt(0, 1_000_000);
  return value.toString().padStart(OTP_LENGTH, '0');
}

export function hashSecret(value: string, pepper: string): string {
  return crypto.createHmac('sha256', pepper).update(value).digest('hex');
}

export function verifySecretHash(
  plain: string,
  expectedHash: string,
  pepper: string,
): boolean {
  const actualHash = hashSecret(plain, pepper);
  const actualBuf = Buffer.from(actualHash, 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export function resolveUserRole(
  email: string,
  adminEmails: ReadonlySet<string>,
): 'ADMIN' | 'USER' {
  return adminEmails.has(email.toLowerCase()) ? 'ADMIN' : 'USER';
}
