import type { PrismaClient, UserRole } from '@prisma/client';
import {
  OTP_COOLDOWN_MS,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
  generateOpaqueToken,
  generateOtpCode,
  hashSecret,
  normalizeGmail,
  resolveUserRole,
  verifySecretHash,
} from '../domain/auth-rules.js';
import { AppError } from '../domain/errors.js';
import type { EmailSender } from './email-service.js';
import type { TokenService } from './token-service.js';

export interface AuthUserDto {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthSessionDto {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDto;
}

export interface AuthServiceDeps {
  prisma: PrismaClient;
  emailSender: EmailSender;
  tokenService: TokenService;
  otpPepper: string;
  refreshPepper: string;
  adminEmails: ReadonlySet<string>;
  now?: () => Date;
}

export class AuthService {
  private readonly now: () => Date;

  constructor(private readonly deps: AuthServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async requestOtp(rawEmail: string): Promise<{ email: string; ttlSeconds: number }> {
    const email = normalizeGmail(rawEmail);
    const current = this.now();

    const latest = await this.deps.prisma.otpCode.findFirst({
      where: { email },
      orderBy: { createdAt: 'desc' },
    });
    if (latest && current.getTime() - latest.createdAt.getTime() < OTP_COOLDOWN_MS) {
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        'กรุณารอ 60 วินาทีก่อนขอรหัส OTP ใหม่อีกครั้ง',
      );
    }

    await this.deps.prisma.otpCode.updateMany({
      where: { email, consumedAt: null },
      data: { consumedAt: current },
    });

    const otpCode = generateOtpCode();
    const existingUser = await this.deps.prisma.user.findUnique({ where: { email } });

    await this.deps.prisma.otpCode.create({
      data: {
        email,
        userId: existingUser?.id ?? null,
        codeHash: hashSecret(otpCode, this.deps.otpPepper),
        expiresAt: new Date(current.getTime() + OTP_TTL_MS),
        createdAt: current,
      },
    });

    await this.deps.emailSender.sendOtp(email, otpCode, Math.round(OTP_TTL_MS / 60000));
    return { email, ttlSeconds: Math.round(OTP_TTL_MS / 1000) };
  }

  async verifyOtp(rawEmail: string, rawCode: string): Promise<AuthSessionDto> {
    const email = normalizeGmail(rawEmail);
    const code = rawCode.trim();
    const current = this.now();

    const record = await this.deps.prisma.otpCode.findFirst({
      where: { email, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) {
      throw new AppError(400, 'OTP_NOT_FOUND', 'ไม่พบรหัส OTP ที่ใช้งานได้ กรุณาขอรหัสใหม่');
    }
    if (record.expiresAt.getTime() < current.getTime()) {
      throw new AppError(400, 'OTP_EXPIRED', 'รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่');
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      throw new AppError(429, 'OTP_LOCKED', 'กรอกรหัสผิดเกินจำนวนครั้งที่กำหนด กรุณาขอรหัสใหม่');
    }

    const valid = verifySecretHash(code, record.codeHash, this.deps.otpPepper);
    if (!valid) {
      await this.deps.prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new AppError(400, 'OTP_INVALID', 'รหัส OTP ไม่ถูกต้อง');
    }

    await this.deps.prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: current },
    });

    const role = resolveUserRole(email, this.deps.adminEmails);
    const user = await this.deps.prisma.user.upsert({
      where: { email },
      update: role === 'ADMIN' ? { role: 'ADMIN' } : {},
      create: { email, role },
    });

    return this.issueSession(user);
  }

  async refreshSession(rawRefreshToken: string): Promise<AuthSessionDto> {
    const current = this.now();
    const tokenHash = hashSecret(rawRefreshToken, this.deps.refreshPepper);
    const stored = await this.deps.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!stored || stored.revokedAt !== null || stored.expiresAt.getTime() < current.getTime()) {
      throw new AppError(401, 'REFRESH_INVALID', 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
    }

    await this.deps.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: current },
    });

    return this.issueSession(stored.user);
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    const tokenHash = hashSecret(rawRefreshToken, this.deps.refreshPepper);
    await this.deps.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: this.now() },
    });
  }

  private async issueSession(user: AuthUserDto): Promise<AuthSessionDto> {
    const current = this.now();
    const refreshToken = generateOpaqueToken();
    await this.deps.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashSecret(refreshToken, this.deps.refreshPepper),
        expiresAt: new Date(current.getTime() + REFRESH_TOKEN_TTL_MS),
        createdAt: current,
      },
    });
    const accessToken = this.deps.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }
}
