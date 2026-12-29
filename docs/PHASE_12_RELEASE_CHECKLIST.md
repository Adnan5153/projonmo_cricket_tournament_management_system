# PCL — Phase 12 Release Readiness & Security Checklist

**Date:** 2026-12-26  
**Scope:** Full platform audit across Supabase PostgreSQL 17 (`pcl-dev`), NestJS 11 API (`backend/api/`), 4 shared Dart packages, and 3 independent Flutter Android apps (`super_admin`, `tournament_admin`, `spectator`).

---

## 1. Automated Verification Completed (Evidence Recorded)

- [x] **Database (`pcl-dev`, `olwoobyaixqsmppbgsxz`):** 29 tables, 29 RLS-enabled (zero public policies blocking PostgREST), 17 enums, 19 `CHECK` constraints, 4 partial unique indexes; Prisma schema valid with 0 warnings; security advisor reports 0 errors/warnings.
- [x] **Backend (`backend/api/`):** Strict TypeScript (`tsc --noEmit` Exit 0), `nest build` (Exit 0), **15/15 Jest suites (44/44 tests passed)**, 51 OpenAPI routes mapped, Socket.IO `/live` gateway initialized, default-deny `JwtAuthGuard` verified (`401` on protected routes), `argon2id` hashing & refresh reuse detection unit-tested.
- [x] **Shared Dart Packages (`packages/`):** `pcl_domain`, `pcl_api_client`, `pcl_localization`, `pcl_design_system` — zero analyzer issues; unit tests passing (`+4`).
- [x] **3 Independent Android Apps (`apps/`):** `com.pcl.superadmin`, `com.pcl.tournamentadmin`, `com.pcl.spectator` — zero analyzer issues; widget tests passing (`+6`); Spectator verified free of login/logout/admin controls.
- [x] **Agent & Repo Hygiene:** `scripts/verify-agent-setup.mjs` passes; `.github/workflows/` CI definitions added (`repo-hygiene.yml`, `backend-ci.yml`, `flutter-ci.yml`).

---

## 2. Remaining Pre-Production Manual Gates (Do Not Skip)

- [ ] **Local Backend Connection:** Copy `backend/api/.env.example` → `backend/api/.env` with Supabase `pcl-dev` pooled `DATABASE_URL` (`:6543?pgbouncer=true`), direct `DIRECT_URL` (`:5432`), and a 32+ char random `JWT_ACCESS_SECRET`.
- [ ] **Seed Permissions & Super Admin:** Run `npm run prisma:seed:permissions` and `npm run prisma:seed:super-admin` (env vars only; never commit passwords).
- [ ] **Live DB E2E Integration Tests:** Exercise full lifecycle against `pcl-dev` (create tournament → assign admin → teams/rosters → fixture/toss/start → live balls/corrections/Super Over/finalize → verify NRR standings + WebSocket events + negative cross-tournament 403 tests).
- [ ] **Wire Live Scoring Selectors:** Bind `LiveScoringScreen` in `apps/tournament_admin` to live innings/batter/bowler IDs fetched from backend (currently previews ball intent chips).
- [ ] **Android Licenses & Device Testing:** Run `flutter doctor --android-licenses`, build/install debug APKs on `CPH2709` / `Pixel_10`, and configure external release signing keystores outside Git.
- [ ] **External Providers (Still TBD):** Approve backend API hosting, media/file storage, live streaming/replay vendor (Mux / Cloudflare Stream), push notifications (FCM), voice-to-text (EN/BN), and Sentry/monitoring.
- [ ] **Security & Backup Drills:**
  - Rotate/env-protect the plaintext API key noted in `~/.gemini/config/mcp_config.json` (`StitchMCP`).
  - Verify Supabase automated backup & restore procedure before staging/production cutover.
  - Review the 47 `INFO: unindexed_foreign_keys` advisor items before high-load tournament days.
  - Clean up the nested Git repo layout (`D:\Adnan\Projonmo` vs `projonmo_cricket_tournament_management_system`) and commit Phases 0–12 cleanly.
