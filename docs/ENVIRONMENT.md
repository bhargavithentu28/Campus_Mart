# CampusMart — Environment Variables Reference

All runtime environment variables used directly in `apps/api` and `apps/web` are listed below. Never expose backend secrets via `VITE_` variables or commit `.env` files.

| Variable | Purpose | Required | Service | Example Placeholder | Where to Obtain | Vercel Scope |
|---|---|---|---|---|---|---|
| `DEMO_MODE` | Temporary database-free mode (`true` makes `DATABASE_URL` optional, blocks Prisma connections, serves in-memory demo data, and disables auth/admin/uploads) | Optional (`false`) | Backend | `false` | Configured directly | Production / Preview (temporary no-DB demo only) |
| `DATABASE_URL` | PostgreSQL connection string for Prisma ORM (optional only when `DEMO_MODE=true`; use Neon pooler URL in production) | Required in Production (unless `DEMO_MODE=true`) | Backend | `postgresql://user:pass@ep-example-pooler.neon.tech/neondb?sslmode=require&pgbouncer=true&connection_limit=5` | Neon Console → Connection Details (Pooled) | Production, Preview |
| `JWT_SECRET` | Signing secret for JWT access tokens & stateless OTP challenge tokens | Required in Production | Backend | `replace-with-min-32-char-random-secret` | `openssl rand -hex 32` | Production, Preview |
| `JWT_REFRESH_SECRET` | Signing secret for JWT refresh tokens | Required in Production | Backend | `replace-with-different-32-char-secret` | `openssl rand -hex 32` | Production, Preview |
| `JWT_EXPIRES_IN` | Access token lifetime | Optional (`15m`) | Backend | `15m` | Configured directly | Production, Preview |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | Optional (`7d`) | Backend | `7d` | Configured directly | Production, Preview |
| `NODE_ENV` | Runtime mode (`development` or `production`) | Optional (Vercel sets `production`) | Backend | `production` | Managed by Vercel | Production / Preview |
| `PORT` | Local HTTP server port (unused on Vercel runtime) | Optional (`5000`) | Backend | `5000` | Local `.env` only | Development only |
| `CLIENT_URL` | Additional comma-separated trusted CORS origins (exact Vercel deployment hostnames are auto-allowed; wildcard subdomains are rejected) | Optional | Backend | `https://campusmart.vercel.app` | Vercel Project Domain | Production, Preview |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID(s) (comma-separated) used server-side to verify Google ID token audience (`aud`) | Optional (Required for Google Sign-In) | Backend | `1234567890-abc.apps.googleusercontent.com` | Google Cloud Console → Credentials | Production, Preview |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud identifier for signed browser uploads | Optional | Backend | `your-cloud-name` | Cloudinary Dashboard | Production, Preview |
| `CLOUDINARY_API_KEY` | Cloudinary API key paired with signed upload signature | Optional | Backend | `123456789012345` | Cloudinary Dashboard | Production, Preview |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret used server-side to sign uploads (`SHA-1`) | Optional | Backend | `your-cloudinary-api-secret` | Cloudinary Dashboard | Production, Preview |
| `GEMINI_API_KEY` | Google Gemini API key for AI descriptions, price prediction, moderation & chat helpers | Optional | Backend | `AIzaSy-example-key` | Google AI Studio | Production, Preview |
| `VITE_API_URL` | Custom external API URL override (leave unset/empty for same-origin Vercel Services routing) | Optional | Frontend | `""` | Leave unset on Vercel Services | Optional |
