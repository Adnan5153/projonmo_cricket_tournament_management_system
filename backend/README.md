# `backend/` — Shared NestJS API (`backend/api/`)

> **Status:** **Phases 3–7 & 11 Backend Implemented** (NestJS 11 + Prisma 6.19.3 + Auth/RBAC/Audit + Tournaments/Groups/Teams/Players/Fixtures/Toss/Setup + Authoritative Cricket Scoring Engine + Socket.IO `/live` gateway + provider-independent Broadcasts/Replays/Notifications ports; **51 OpenAPI routes**, **15 Jest suites / 44 passing tests**). Live streaming & push providers remain **TBD/unconfigured**.

Single trusted backend boundary for all three Flutter apps:
- Owns authentication, RBAC, tournament scoping, DTO validation, audit logs, and PostgreSQL access (Supabase `pcl-dev`, sole connector).
- Houses the **authoritative cricket scoring engine** (transactional delivery processing + deterministic recalculation — Phase 6).
- Broadcasts backend-confirmed events via Socket.IO WebSockets (Phase 7).

## Commands (`backend/api/`)

```bash
npm install                  # Install dependencies
npm run prisma:validate      # Validate ../../database/prisma/schema.prisma
npm run prisma:generate      # Generate Prisma Client from shared schema
npm run typecheck            # Strict TypeScript check (tsc --noEmit)
npm run build                # Compile NestJS to dist/
npm test                     # Run Jest unit tests
npm run start:dev            # Start dev server on PORT=3001 (prefix=/api/v1)
npm run prisma:seed:permissions  # Idempotent permissions catalog seed (requires DATABASE_URL)
```

Copy `backend/api/.env.example` to `backend/api/.env` locally (never commit `.env`). OpenAPI docs serve at `/api/docs` outside production.
