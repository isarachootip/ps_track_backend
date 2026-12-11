# Put & Track — Backend API, Admin Portal & VPS Deployment

Separate backend repository for the `ps_track` Flutter application.

## Components
- `server/` — Fastify + TypeScript + Prisma + PostgreSQL API (Gmail-only OTP auth, LWW sync, Admin status endpoints)
- `admin-web/` — Vite + React + TypeScript Admin Dashboard showing **all task statuses** (`open`, `in_progress`, `overdue`, `completed`, `cancelled`) across all users (Nginx also proxies `/api/*` to `server:4000`)
- `docker-compose.coolify.yml` — Ready for **Coolify** (no Caddy, no host port conflicts; point Coolify domain to `admin-web:80`)
- `deploy/` — Standalone `docker-compose.yml` + Caddy HTTPS for plain VPS without Coolify

## Deploy with Coolify
1. Push this repo to GitHub (`ps_track_backend`).
2. In Coolify: **New Resource → Git Repository → Build Pack: Docker Compose**.
3. Set **Docker Compose Location** to `/docker-compose.coolify.yml`.
4. Under **Services → `admin-web`**, set Domain to `https://track.yourdomain.com:80` (leave `server` and `postgres` without public domains).
5. Add Environment Variables from `deploy/.env.example` (`POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_PEPPER`, `ADMIN_EMAILS`, `CORS_ORIGIN`, `EMAIL_PROVIDER`, and SMTP/Resend credentials).
6. Click **Deploy**.

## Build Flutter App Pointing to Your VPS

```bash
flutter build apk --release --dart-define=API_BASE_URL=https://track.yourdomain.com
```
