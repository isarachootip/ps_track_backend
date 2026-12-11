import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import type { AdminTaskService } from '../src/services/admin-task-service.js';
import type { AuthService } from '../src/services/auth-service.js';
import type { SyncService } from '../src/services/sync-service.js';
import { TokenService } from '../src/services/token-service.js';

describe('API route guards & validation', () => {
  const tokenService = new TokenService('test-access-secret-1234567890');

  async function createTestApp() {
    const authService = {
      requestOtp: async (email: string) => ({ email, ttlSeconds: 300 }),
      verifyOtp: async (email: string) => ({
        accessToken: tokenService.signAccessToken({
          sub: 'u1',
          email,
          role: 'USER',
        }),
        refreshToken: 'opaque-refresh-token-123456',
        user: { id: 'u1', email, role: 'USER' as const },
      }),
      refreshSession: async () => ({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
        user: { id: 'u1', email: 'user@gmail.com', role: 'USER' as const },
      }),
      logout: async () => undefined,
    } as unknown as AuthService;

    const syncService = {
      syncUserData: async () => ({
        serverTime: '2026-12-11T03:00:00.000Z',
        tasks: [],
        notes: [],
      }),
    } as unknown as SyncService;

    const adminTaskService = {
      listAllTasks: async () => ({ items: [], total: 0, page: 1, pageSize: 50 }),
      getTaskSummary: async () => ({
        total: 2,
        open: 1,
        inProgress: 0,
        overdue: 0,
        completed: 1,
        cancelled: 0,
        userCount: 1,
      }),
      listUsers: async () => [],
    } as unknown as AdminTaskService;

    return buildApp({
      authService,
      syncService,
      adminTaskService,
      tokenService,
      corsOrigin: 'http://localhost:5173',
      cookieSecure: false,
      enableRateLimit: false,
    });
  }

  it('responds ok on /api/health', async () => {
    const app = await createTestApp();
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe('ok');
    await app.close();
  });

  it('rejects /api/sync without bearer token', async () => {
    const app = await createTestApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: { tasks: [], notes: [] },
    });
    expect(res.statusCode).toBe(401);
    await app.close();
  });

  it('blocks USER role from /api/admin/summary with 403', async () => {
    const app = await createTestApp();
    const userToken = tokenService.signAccessToken({
      sub: 'u1',
      email: 'staff@gmail.com',
      role: 'USER',
    });
    const res = await app.inject({
      method: 'GET',
      url: '/api/admin/summary',
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(res.statusCode).toBe(403);
    await app.close();
  });

  it('allows ADMIN role to query /api/admin/summary', async () => {
    const app = await createTestApp();
    const adminToken = tokenService.signAccessToken({
      sub: 'a1',
      email: 'admin@gmail.com',
      role: 'ADMIN',
    });
    const res = await app.inject({
      method: 'GET',
      url: '/api/admin/summary',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().total).toBe(2);
    await app.close();
  });

  it('validates 6-digit OTP format on /api/auth/verify-otp', async () => {
    const app = await createTestApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/verify-otp',
      payload: { email: 'user@gmail.com', code: 'abc' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });
});
