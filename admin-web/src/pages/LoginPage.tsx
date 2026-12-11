import { useState, type FormEvent } from 'react';
import { adminApi, ApiClientError } from '../api/client';
import type { AuthUser } from '../api/types';

interface Props {
  onAuthenticated: (user: AuthUser) => void;
}

export function LoginPage({ onAuthenticated }: Props) {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.endsWith('@gmail.com')) {
      setError('กรุณาใช้อีเมล @gmail.com เท่านั้น');
      return;
    }
    setBusy(true);
    try {
      await adminApi.requestOtp(trimmed);
      setStep('otp');
      setInfo(`ส่งรหัส OTP 6 หลักไปที่ ${trimmed} แล้ว (หมดอายุใน 5 นาที)`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'ส่ง OTP ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const session = await adminApi.verifyOtp(email.trim().toLowerCase(), code.trim());
      if (session.user.role !== 'ADMIN') {
        await adminApi.logout();
        setError('บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ (ADMIN)');
        return;
      }
      onAuthenticated(session.user);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'ยืนยัน OTP ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="card login-card">
        <h1>Put &amp; Track Admin</h1>
        <p className="muted">
          เข้าสู่ระบบผู้ดูแลด้วย Gmail และรหัสผ่านแบบใช้ครั้งเดียว (OTP)
        </p>

        {step === 'email' ? (
          <form onSubmit={handleRequestOtp}>
            <div className="field">
              <label htmlFor="admin-email">Gmail Address</label>
              <input
                id="admin-email"
                type="email"
                required
                placeholder="admin@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && <div className="error-banner">{error}</div>}
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 18 }}
              disabled={busy}
            >
              {busy ? 'กำลังส่งรหัส...' : 'ส่งรหัส OTP ทาง Gmail'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            {info && (
              <p className="muted" style={{ marginTop: 12, color: '#15803d' }}>
                {info}
              </p>
            )}
            <div className="field">
              <label htmlFor="admin-otp">รหัส OTP 6 หลัก</label>
              <input
                id="admin-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            {error && <div className="error-banner">{error}</div>}
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 18 }}
              disabled={busy || code.length !== 6}
            >
              {busy ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 8 }}
              onClick={() => {
                setStep('email');
                setCode('');
                setError(null);
              }}
            >
              เปลี่ยนอีเมล / ขอรหัสใหม่
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
