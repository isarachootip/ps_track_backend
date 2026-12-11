import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { requireAdmin } from '../middleware/auth-guard.js';
import type { AdminTaskService } from '../services/admin-task-service.js';

const adminTasksQuerySchema = z.object({
  status: z
    .enum(['all', 'open', 'in_progress', 'overdue', 'completed', 'cancelled'])
    .default('all'),
  userEmail: z.string().optional(),
  search: z.string().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

export interface AdminRoutesOptions {
  adminTaskService: AdminTaskService;
  requireAuth: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
}

export function registerAdminRoutes(
  app: FastifyInstance,
  options: AdminRoutesOptions,
): void {
  const preHandler = [options.requireAuth, requireAdmin];

  app.get('/api/admin/tasks', { preHandler }, async (request) => {
    const query = adminTasksQuerySchema.parse(request.query);
    return options.adminTaskService.listAllTasks(query);
  });

  app.get('/api/admin/summary', { preHandler }, async () => {
    return options.adminTaskService.getTaskSummary();
  });

  app.get('/api/admin/users', { preHandler }, async () => {
    return { users: await options.adminTaskService.listUsers() };
  });
}
