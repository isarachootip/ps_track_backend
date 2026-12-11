# Put & Track — Backend API, Admin Portal & VPS Deployment

Separate backend repository for the `ps_track` Flutter application.

## Components
- `server/` — Fastify + TypeScript + Prisma + PostgreSQL API (Gmail-only OTP auth, LWW sync, Admin status endpoints)
- `admin-web/` — Vite + React + TypeScript Admin Dashboard showing **all task statuses** (`open`, `in_progress`, `overdue`, `completed`, `cancelled`) across all users
- `deploy/` — `docker-compose.yml` + Caddy automatic HTTPS reverse proxy

## Quick VPS Deployment

```bash
cd deploy
cp .env.example .env
# Edit .env with your DOMAIN, ADMIN_EMAILS, secrets, and Gmail App Password (or Resend API key)
docker compose up -d --build
```

## Build Flutter App Pointing to Your VPS

```bash
flutter build apk --release --dart-define=API_BASE_URL=https://track.yourdomain.com
```
