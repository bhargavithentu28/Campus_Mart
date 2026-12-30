# CampusMart — Single-Project Vercel Deployment Guide (Vercel Services)

This guide explains how CampusMart deploys both the **React/Vite frontend (`apps/web`)** and **Express + Prisma + Socket.IO backend (`apps/api`)** under a **single Vercel project** using **Vercel Services** — with no external app hosting (no Render, Railway, or Heroku).

---

## 1. Architecture on Vercel

```text
                        https://<your-project>.vercel.app
                                       │
                        Vercel Services Ingress (vercel.json)
                          ├── /api/v1/*    ──▶ backend (apps/api Express + Fluid Compute)
                          ├── /api/*       ──▶ backend (apps/api Express)
                          ├── /socket.io/* ──▶ backend (apps/api WebSocket / Socket.IO)
                          ├── /health      ──▶ backend (apps/api Health Check)
                          └── /*           ──▶ frontend (apps/web Vite Static SPA + index.html fallback)
                                       │
                                       ▼
                        PostgreSQL (Neon) + Cloudinary + Gemini AI
```

- **Same-origin routing** eliminates cross-origin cookie issues (`SameSite=Lax` works directly over HTTPS) and removes hardcoded `localhost` URLs in production.
- **Node.js Fluid Compute** (enabled by default on Vercel, including Hobby with 300s `maxDuration` and WebSocket support) executes `apps/api/src/index.ts`.

---

## 2. Vercel Dashboard Settings

When importing `https://github.com/bhargavithentu28/Campus_Mart` at https://vercel.com/new (or updating an existing project's Settings):

| Setting | Value |
|---|---|
| **Framework Preset** | `Services` |
| **Root Directory** | `./` (repository root) |
| **Install Command** | Configured per service in `vercel.json` (`cd ../.. && npm install`) |
| **Build Command** | Configured per service in `vercel.json` |
| **Output Directory** | Configured on `frontend` service (`dist` inside `apps/web`) |
| **Node.js Version** | `22.x` (matches `.nvmrc` and `package.json` `"engines": { "node": ">=22.0.0" }`) |

> **Important:** Because `vercel.json` defines the `services` key, make sure the project's **Framework Preset** in Vercel Project Settings → Build & Deployment is set to **Services**, and clear any manual Root Directory override so it stays `./`.

---

## 3. Service Configuration (`vercel.json`)

- **`frontend` service (`apps/web`)**:
  - `framework`: `vite`
  - `installCommand`: `cd ../.. && npm install`
  - `buildCommand`: `cd ../.. && npm run build:web`
  - `outputDirectory`: `dist`
  - `rewrites`: `{ "source": "/(.*)", "destination": "/index.html" }` for React deep-link refreshes.
- **`backend` service (`apps/api`)**:
  - `framework`: `express`
  - `entrypoint`: `src/index.ts`
  - `installCommand`: `cd ../.. && npm install`
  - `buildCommand`: `cd ../.. && npm run build:api`
  - `functions["src/index.ts"]`: `maxDuration: 300` (Hobby plan limit) and `includeFiles: "../../node_modules/.prisma/client/**"`.

---

## 4. Environment Variables Checklist

Configure these in **Vercel Project → Settings → Environment Variables** (Production & Preview):

### Temporary No-Database Demo Deployment (`DEMO_MODE=true`)
If you have not connected PostgreSQL yet and want to deploy CampusMart on Vercel temporarily for UI/catalog preview:
| Variable | Value / Notes |
|---|---|
| `DEMO_MODE` | Set to `true` (makes `DATABASE_URL`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` optional, prevents all Prisma connection attempts, serves read-only in-memory catalog data, and disables real authentication, admin console, uploads, and moderation reports). Remove or set to `false` once PostgreSQL is connected. |

### Required Backend Variables (Normal Production Mode)
| Variable | Value / Notes |
|---|---|
| `DATABASE_URL` | Pooled PostgreSQL URL (Neon Console → Connection Details → **Pooled connection**), e.g. `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require&pgbouncer=true&connection_limit=5` |
| `JWT_SECRET` | Minimum 32-character random secret (`openssl rand -hex 32`) |
| `JWT_REFRESH_SECRET` | Different minimum 32-character random secret (`openssl rand -hex 32`) |

### Optional / Integration Variables
| Variable | Value / Notes |
|---|---|
| `JWT_EXPIRES_IN` | Optional, defaults to `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Optional, defaults to `7d` |
| `CLIENT_URL` | Optional comma-separated extra trusted origins (custom domains); exact `VERCEL_URL`, `VERCEL_BRANCH_URL`, and `VERCEL_PROJECT_PRODUCTION_URL` origins are automatically allowed without wildcards |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID(s) required for server-side ID token verification on `POST /api/v1/auth/google-login` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (for direct browser → Cloudinary signed uploads) |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (server-side SHA-1 signing) |
| `GEMINI_API_KEY` | Google Gemini API key (if omitted, simulated AI fallback is used) |
| `VITE_API_URL` | **Leave unset/empty** on Vercel Services so the frontend sends same-origin `/api/v1` and `/socket.io` requests |

---

## 5. Database Configuration & Migrations

CampusMart uses PostgreSQL via Prisma ORM (`apps/api/prisma/schema.prisma`) and reuses a singleton `PrismaClient` on `globalThis` across warm Fluid Compute invocations.

1. Keep your existing Neon PostgreSQL database and data intact.
2. In Vercel, use the **pooled** Neon `DATABASE_URL` (`-pooler` hostname with `?sslmode=require&pgbouncer=true&connection_limit=5`).
3. To apply schema migrations or seed initial data from a machine that can reach your Neon DB (using your direct/unpooled connection string if running `migrate deploy`):
   ```bash
   npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
   npm run prisma:seed --workspace=apps/api
   ```

---

## 6. Google ID Token Auth & Email OTP Delivery

- **Email OTP:** `sendOTP` issues both a short-lived signed JWT `otpToken` and an HTTP-only `otpChallenge` cookie, so OTP verification works statelessly across Vercel serverless instances. **Important:** No SMTP client (`nodemailer`) or transactional email SDK (e.g. Resend/SendGrid) is currently wired in `apps/api`, and `devCode` is suppressed when `NODE_ENV=production`. To deliver OTP codes to user inboxes in production, configure an email provider in `AuthService.sendOtp` and supply its credentials in Vercel (for example, SMTP `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, or a transactional API such as `RESEND_API_KEY` + `EMAIL_FROM`).
- **Google Authentication (Server-Side ID Token Verification):** `POST /api/v1/auth/google-login` requires a signed Google ID token (`{ idToken }` or `{ credential }`) and verifies it server-side via `google-auth-library` (`OAuth2Client.verifyIdToken`) against `GOOGLE_CLIENT_ID`, checking `email_verified === true`, `sub`, and the university email domain. Any client-supplied `email`, `name`, `avatar`, or `googleId` fields are ignored/rejected. Set `GOOGLE_CLIENT_ID` in Vercel Environment Variables and whitelist `https://<your-project>.vercel.app` in Google Cloud Console → **Authorized JavaScript origins** (and redirect URIs if an OAuth code flow is added later).

---

## 7. Step-by-Step Deployment from Vercel Dashboard

1. Open https://vercel.com/new and import `bhargavithentu28/Campus_Mart` (or open your existing `campus-mart-api` project Settings).
2. Under **Settings → Build & Deployment**:
   - Set **Framework Preset** to **Services**.
   - Confirm **Root Directory** is `./`.
   - Clear any manual Build/Output Command overrides so `vercel.json` controls each service.
3. Under **Settings → Environment Variables**:
   - **With PostgreSQL connected:** Add `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` (and optional `GOOGLE_CLIENT_ID`, `CLOUDINARY_*`, `GEMINI_API_KEY`).
   - **Temporary Demo Mode (without PostgreSQL yet):** Add `DEMO_MODE=true`. Real authentication and sensitive operations are disabled automatically, and no Prisma connections are attempted.
   - Ensure `VITE_API_URL` is **removed or empty**.
4. Trigger **Deploy** (or push to `main`).
5. Once status reaches **READY**, verify:
   - `GET https://<your-app>.vercel.app/` loads the CampusMart UI.
   - `GET https://<your-app>.vercel.app/api/v1/health` returns `{ "status": "online", "runtime": "vercel-fluid", ... }`.
   - `GET https://<your-app>.vercel.app/api/v1/products` returns listings.
   - Refreshing a deep route (or browser reload) serves `index.html` without a 404.

---

## 8. Known Limitations on Vercel & Troubleshooting

- **Vercel Services Beta & Dashboard Preset:** Vercel Services is in Beta on all plans and requires the **Services** preset in Project Settings. If Vercel rejects `services` during build, verify the project Framework Preset is set to `Services` (not `Vite` or `Other`) and no top-level `buildCommand`/`outputDirectory` overrides are set in the dashboard.
- **Multi-Instance Socket.IO Presence:** Socket.IO runs over WebSockets (`transports: ['websocket']`) on Vercel Fluid Compute with automatic reconnection and 5-second REST message sync in `ChatDrawer`. However, in-memory Socket.IO rooms/presence (`onlineUsers`) are per-instance; for cross-instance real-time push at scale, attach `@socket.io/redis-adapter` backed by a Redis store (e.g. Upstash Redis).
- **4.5 MB Request Body Limit:** Vercel Functions cap request bodies at 4.5 MB. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` so `StepPhotos` uploads images directly from the browser to Cloudinary, bypassing the function body cap.
- **In-Memory Fallbacks:** When `DATABASE_URL` is unreachable, services fall back to in-memory data so the UI stays functional, but writes will not persist across cold starts until PostgreSQL is reachable.
