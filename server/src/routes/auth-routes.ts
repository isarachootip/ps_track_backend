import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { REFRESH_TOKEN_TTL_MS } from '../domain/auth-rules.js';
import { AppError } from '../domain/errors.js';
import type { AuthService } from '../services/auth-service.js';

const REFRESH_COOKIE_NAME = 'ps_track_refresh';

const requestOtpSchema = z.object({
  email: z.string().email(),
});

const verifyOtpSchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/, 'รหัส OTP ต้องเป็นตัวเลข 6 หลัก'),
});

const refreshBodySchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

export interface AuthRoutesOptions {
  authService: AuthService;
  cookieSecure: boolean;
  requireAuth: (req: import('fastify').FastifyRequest, reply: import('fastify').FastifyReply) => Promise<void>;
}

export function registerAuthRoutes(
  app: FastifyInstance,
  options: AuthRoutesOptions,
): void {
  const { authService, cookieSecure, requireAuth } = options;

  app.post('/api/auth/request-otp', async (request) => {
    const body = requestOtpSchema.parse(request.body);
    return authService.requestOtp(body.email);
  });

  app.post('/api/auth/verify-otp', async (request, reply) => {
    const body = verifyOtpSchema.parse(request.body);
    const session = await authService.verifyOtp(body.email, body.code);
    reply.setCookie(REFRESH_COOKIE_NAME, session.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: cookieSecure,
      path: '/api/auth',
      maxAge: Math.floor(REFRESH_TOKEN_TTL_MS / 1000),
    });
    return session;
  });

  app.post('/api/auth/refresh', async (request, reply) => {
    const parsed = refreshBodySchema.parse(request.body ?? {});
    const token = parsed.refreshToken ?? request.cookies[REFRESH_COOKIE_NAME];
    if (!token) {
      throw new AppError(401, 'MISSING_REFRESH_TOKEN', 'ไม่พบ Refresh Token');
    }
    const session = await authService.refreshSession(token);
    reply.setCookie(REFRESH_COOKIE_NAME, session.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: cookieSecure,
      path: '/api/auth',
      maxAge: Math.floor(REFRESH_TOKEN_TTL_MS / 1000),
    });
    return session;
  });

  app.post('/api/auth/logout', async (request, reply) => {
    const parsed = refreshBodySchema.parse(request.body ?? {});
    const token = parsed.refreshToken ?? request.cookies[REFRESH_COOKIE_NAME];
    await authService.logout(token);
    reply.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    return { ok: true };
  });

  app.get('/api/auth/me', { preHandler: [requireAuth] }, async (request) => {
    return { user: request.authUser };
  });
}
