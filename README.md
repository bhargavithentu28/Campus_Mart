# Campus_Mart

CampusMart is a peer-to-peer campus marketplace built as an npm workspaces monorepo (`apps/web`, `apps/api`, `packages/shared-types`, `packages/validation`) and configured for **single-project Vercel Services** deployment.

## Key Features
- **Marketplace & Discovery:** Browse, filter, sort, paginate, and search campus listings (`BUY`, `SELL`, `RENT`, `BORROW`, `EXCHANGE`, `DONATE`), plus AI natural-language search and saved searches.
- **Verified University Access:** `.edu` / `.edu.in` / `.ac.in` Email OTP authentication (stateless HMAC/JWT OTP challenge compatible with serverless instances) and JWT access/refresh sessions.
- **5-Step Listing Wizard:** Direct Cloudinary signed uploads (or base64 fallback), AI description generation, AI category/tag suggestions, and AI price prediction via `@google/genai`.
- **Real-Time Campus Chat:** Socket.IO WebSocket messaging with Offer & Meetup proposals, AI chat summaries, quick replies, and reconnect synchronization.
- **Wishlist, Reviews, Profile & Admin Console:** Saved wishlist, seller ratings/reviews, moderation reports, user listing management, and role-scoped admin console.

## Monorepo Structure
```text
CampusMart/
├── apps/
│   ├── api/                 # Express + Prisma ORM + Socket.IO backend service
│   └── web/                 # React 19 + Vite + Tailwind CSS v4 frontend service
├── packages/
│   ├── shared-types/        # Shared TypeScript interfaces & enums
│   └── validation/          # Shared Zod validation schemas
├── vercel.json              # Single-project Vercel Services configuration
└── package.json             # Workspace scripts
```

## Local Development
1. Copy `.env.example` to `.env` (and optionally `apps/api/.env`) and set `DATABASE_URL` (optional for offline fallback demo mode).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run both the Vite frontend (`http://localhost:5173`) and Express + Socket.IO API (`http://localhost:5000`):
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev` — Run `apps/api` and `apps/web` concurrently
- `npm run build` — Build shared packages, generate Prisma Client if missing, and compile `apps/api` + `apps/web`
- `npm run lint` — Run TypeScript typechecking across `apps/api` and `apps/web`
- `npm test` — Run backend verification tests (`apps/api/test/phase4.test.ts`)

## Deployment (Vercel Only)
This project deploys both the React/Vite frontend and Express/Socket.IO backend under **one Vercel project** using **Vercel Services** (`vercel.json`). See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) for the complete dashboard setup guide.
