# CampusMart Deployment Guide

CampusMart is deployed as a **single Vercel project** using **Vercel Services** (`vercel.json` at repository root `./`). Render, Railway, Heroku, and separate frontend/backend hosts are not used.

For the complete dashboard walkthrough, environment variable table, OAuth redirect setup, and troubleshooting guide, see [`../VERCEL_DEPLOYMENT.md`](../VERCEL_DEPLOYMENT.md).

## Architecture Overview

- **Root Directory:** `./`
- **Application Preset:** `Services`
- **Frontend Service (`services.frontend`):** `apps/web` (`vite`, static output `apps/web/dist`)
- **Backend Service (`services.backend`):** `apps/api` (`express`, entrypoint `src/index.ts` running on Fluid Compute)
- **Database:** External PostgreSQL via `DATABASE_URL` (Prisma ORM)

## Same-Domain Routing (`vercel.json`)

- `/api/v1/*`, `/api/*`, `/socket.io/*`, `/health` → `backend`
- `/*` → `frontend` (with SPA fallback rewrite to `/index.html`)

## Quick Verification Before Deploying

```bash
npm install
npm run lint
npx prisma validate --schema=apps/api/prisma/schema.prisma
npm run build
npm test
```
