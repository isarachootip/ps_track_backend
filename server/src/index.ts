import { loadEnv, parseAdminEmails } from './config/env.js';
import { createPrismaClient } from './db/prisma.js';
import { AdminTaskService } from './services/admin-task-service.js';
import { AuthService } from './services/auth-service.js';
import { createEmailSender } from './services/email-service.js';
import { SyncService } from './services/sync-service.js';
import { TokenService } from './services/token-service.js';
import { buildApp } from './app.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const prisma = createPrismaClient();
  const emailSender = createEmailSender(env);
  const tokenService = new TokenService(env.JWT_ACCESS_SECRET);
  const adminEmails = parseAdminEmails(env.ADMIN_EMAILS);

  const authService = new AuthService({
    prisma,
    emailSender,
    tokenService,
    otpPepper: env.OTP_PEPPER,
    refreshPepper: env.JWT_REFRESH_SECRET,
    adminEmails,
  });

  const syncService = new SyncService(prisma);
  const adminTaskService = new AdminTaskService(prisma);

  const app = await buildApp({
    authService,
    syncService,
    adminTaskService,
    tokenService,
    corsOrigin: env.CORS_ORIGIN,
    cookieSecure: env.COOKIE_SECURE,
  });

  const shutdown = async () => {
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port: env.PORT, host: env.HOST });
  // eslint-disable-next-line no-console
  console.log(`PS Track API listening on http://${env.HOST}:${env.PORT}`);
}

void main();
