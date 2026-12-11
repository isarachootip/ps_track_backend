import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../domain/errors.js';
import { syncRequestSchema, type SyncService } from '../services/sync-service.js';

export interface SyncRoutesOptions {
  syncService: SyncService;
  requireAuth: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
}

export function registerSyncRoutes(
  app: FastifyInstance,
  options: SyncRoutesOptions,
): void {
  app.post(
    '/api/sync',
    { preHandler: [options.requireAuth] },
    async (request) => {
      if (!request.authUser) {
        throw new AppError(401, 'UNAUTHORIZED', 'กรุณาเข้าสู่ระบบ');
      }
      const payload = syncRequestSchema.parse(request.body);
      return options.syncService.syncUserData(request.authUser.sub, payload);
    },
  );
}
