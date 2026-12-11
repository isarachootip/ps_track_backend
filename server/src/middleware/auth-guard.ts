import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../domain/errors.js';
import type { AccessTokenPayload, TokenService } from '../services/token-service.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AccessTokenPayload;
  }
}

export function createAuthGuard(tokenService: TokenService) {
  return async function requireAuth(
    request: FastifyRequest,
    _reply: FastifyReply,
  ): Promise<void> {
    const header = request.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError(401, 'MISSING_TOKEN', 'กรุณาเข้าสู่ระบบก่อนทำรายการ');
    }
    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(401, 'MISSING_TOKEN', 'กรุณาเข้าสู่ระบบก่อนทำรายการ');
    }
    request.authUser = tokenService.verifyAccessToken(token);
  };
}

export async function requireAdmin(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  if (!request.authUser) {
    throw new AppError(401, 'UNAUTHORIZED', 'กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }
  if (request.authUser.role !== 'ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'บัญชีนี้ไม่มีสิทธิ์เข้าถึงหน้าผู้ดูแลระบบ');
  }
}
