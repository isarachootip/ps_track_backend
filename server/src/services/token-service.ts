import jwt from 'jsonwebtoken';
import { AppError } from '../domain/errors.js';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

export class TokenService {
  constructor(private readonly accessSecret: string) {}

  signAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.accessSecret, {
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.accessSecret);
      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.email !== 'string' ||
        (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
      ) {
        throw new AppError(401, 'INVALID_TOKEN', 'โทเค็นไม่ถูกต้อง');
      }
      return {
        sub: decoded.sub,
        email: decoded.email,
        role: decoded.role,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(401, 'TOKEN_EXPIRED', 'เซสชันหมดอายุ กรุณารีเฟรชหรือเข้าสู่ระบบใหม่');
    }
  }
}
