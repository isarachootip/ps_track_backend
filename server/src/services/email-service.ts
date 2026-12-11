import nodemailer from 'nodemailer';
import type { AppEnv } from '../config/env.js';
import { AppError } from '../domain/errors.js';

export interface EmailSender {
  sendOtp(toEmail: string, otpCode: string, ttlMinutes: number): Promise<void>;
}

function buildOtpHtml(otpCode: string, ttlMinutes: number): string {
  return [
    '<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">',
    '<h2 style="margin:0 0 12px">Put &amp; Track — One-Time Login Code</h2>',
    '<p>ใช้รหัสผ่านแบบใช้ครั้งเดียวด้านล่างเพื่อเข้าสู่ระบบ:</p>',
    `<div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:16px 20px;background:#f3f4f6;border-radius:10px;text-align:center;margin:16px 0">${otpCode}</div>`,
    `<p style="color:#4b5563;font-size:13px">รหัสนี้มีอายุ ${ttlMinutes} นาที และใช้ได้เพียงครั้งเดียว</p>`,
    '</div>',
  ].join('');
}

export class ConsoleEmailSender implements EmailSender {
  async sendOtp(toEmail: string, otpCode: string, ttlMinutes: number): Promise<void> {
    // eslint-disable-next-line no-console
    console.log(`[OTP] To: ${toEmail} | Code: ${otpCode} (valid ${ttlMinutes}m)`);
  }
}

export class SmtpEmailSender implements EmailSender {
  private readonly transporter: nodemailer.Transporter;

  constructor(
    private readonly from: string,
    host: string,
    port: number,
    user: string,
    pass: string,
  ) {
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  async sendOtp(toEmail: string, otpCode: string, ttlMinutes: number): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: toEmail,
      subject: `รหัสเข้าสู่ระบบ Put & Track: ${otpCode}`,
      text: `รหัส OTP ของคุณคือ ${otpCode} (หมดอายุใน ${ttlMinutes} นาที)`,
      html: buildOtpHtml(otpCode, ttlMinutes),
    });
  }
}

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async sendOtp(toEmail: string, otpCode: string, ttlMinutes: number): Promise<void> {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: [toEmail],
        subject: `รหัสเข้าสู่ระบบ Put & Track: ${otpCode}`,
        html: buildOtpHtml(otpCode, ttlMinutes),
      }),
    });
    if (!response.ok) {
      throw new AppError(502, 'EMAIL_DELIVERY_FAILED', 'ไม่สามารถส่งอีเมล OTP ได้ในขณะนี้');
    }
  }
}

export function createEmailSender(env: AppEnv): EmailSender {
  if (env.EMAIL_PROVIDER === 'smtp') {
    if (!env.SMTP_USER || !env.SMTP_PASS) {
      throw new Error('SMTP_USER and SMTP_PASS are required when EMAIL_PROVIDER=smtp');
    }
    return new SmtpEmailSender(
      env.SMTP_FROM,
      env.SMTP_HOST,
      env.SMTP_PORT,
      env.SMTP_USER,
      env.SMTP_PASS,
    );
  }
  if (env.EMAIL_PROVIDER === 'resend') {
    if (!env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is required when EMAIL_PROVIDER=resend');
    }
    return new ResendEmailSender(env.RESEND_API_KEY, env.RESEND_FROM);
  }
  return new ConsoleEmailSender();
}
