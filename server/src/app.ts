import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from './domain/errors.js';
import { createAuthGuard } from './middleware/auth-guard.js';
import { registerAdminRoutes } from './routes/admin-routes.js';
import { registerAuthRoutes } from './routes/auth-routes.js';
import { registerSyncRoutes } from './routes/sync-routes.js';
import type { AdminTaskService } from './services/admin-task-service.js';
import type { AuthService } from './services/auth-service.js';
import type { SyncService } from './services/sync-service.js';
import type { TokenService } from './services/token-service.js';

export interface AppDependencies {
  authService: AuthService;
  syncService: SyncService;
  adminTaskService: AdminTaskService;
  tokenService: TokenService;
  corsOrigin: string;
  cookieSecure: boolean;
  enableRateLimit?: boolean;
}

export async function buildApp(deps: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });

  await app.register(cookie);
  await app.register(cors, {
    origin: deps.corsOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  });

  if (deps.enableRateLimit !== false) {
    await app.register(rateLimit, {
      max: 120,
      timeWindow: '1 minute',
    });
  }

  app.setErrorHandler((err, _request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: err.code,
        message: err.message,
      });
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: err.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง',
        issues: err.issues,
      });
    }
    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'เกิดข้อผิดพลาดภายในระบบ',
    });
  });

  app.get('/api/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
  }));

  const requireAuth = createAuthGuard(deps.tokenService);
  registerAuthRoutes(app, {
    authService: deps.authService,
    cookieSecure: deps.cookieSecure,
    requireAuth,
  });
  registerSyncRoutes(app, { syncService: deps.syncService, requireAuth });
  registerAdminRoutes(app, { adminTaskService: deps.adminTaskService, requireAuth });

  return app;
}
