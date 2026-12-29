# PCL — Phase 1 Architecture Decision Record (ADR)

**Status:** Approved (All 5 Phase 1 exit-gate decisions approved — 2026-12-26)  
**Date:** 2026-12-26  
**Scope:** Conflict resolutions (`C-01`–`C-07`), approved Phase 1 technology selections, monorepo layout, and Git/GitHub foundation prior to **Phase 2 (PostgreSQL Schema & Migrations)**.

> All 5 Phase 1 exit-gate decisions — **C-01–C-07**, **ORM (Prisma)**, **Auth (Self-hosted NestJS JWT + Argon2id + rotating refresh tokens)**, **WebSockets (`@nestjs/platform-socket.io`)**, **Flutter State & Android App IDs (Riverpod + `com.pcl.{superadmin,tournamentadmin,spectator}`)**, and **PostgreSQL Target (Supabase managed PostgreSQL host only)** — were **approved by the product owner on 2026-12-26**.
>
> **Boundary constraint:** Supabase is approved **solely as the managed PostgreSQL database host** accessed exclusively by the NestJS backend via Prisma (`DATABASE_URL`). Flutter apps must **never** connect directly to Supabase/PostgreSQL, and authentication remains **Self-hosted NestJS Auth** (not Supabase Auth) unless separately changed.

---

## Part A — Proposed Resolutions for Conflicts `C-01`–`C-07`

| ID | Conflict Summary | Evidence Checked | Recommended Resolution | Status |
|---|---|---|---|---|
| **C-01** | **Tournament Admin bottom nav** differs between SoT and Stitch. | `SOURCE_OF_TRUTH (1).md` §3 specifies `Dashboard / Matches / Teams / More`. `reference/.../admin_dashboard/code.html` shows `Dashboard / Tournaments / Profile`. | Adopt SoT 4-tab nav (`Dashboard / Matches / Teams / More`) with a persistent **Tournament Switcher** in the header/app bar and Profile inside `More`. | **Approved (2026-12-26)** |
| **C-02** | **Super Admin bottom nav** differs between SoT and Stitch. | `SOURCE_OF_TRUTH (1).md` §3 specifies `Overview / Tournaments / Admins / More`. `reference/.../super_admin_dashboard/code.html` shows `Home / Leagues / Admins / Logs / Settings`. | Adopt SoT 4-tab nav (`Overview / Tournaments / Admins / More`), placing **Activity Logs** and **Platform Settings** inside `More`. (Alternative: 5-tab nav if Logs needs top-level priority.) | **Approved (2026-12-26)** |
| **C-03** | **Tournament creation scope** appears in both Admin and Super Admin Stitch screens. | `SOURCE_OF_TRUTH (1).md` §2.1–2.2 limits tournament creation to Super Admin. Stitch has `create_tournament` (6-step Admin wizard) AND `super_admin_create_edit_tournament` (shorter form + admin assignment). | Enforce **Super Admin only** on the backend and UI. Reuse the richer 6-step wizard UX (`Info → Brand → Format → Rules → Groups → Review`) inside the Super Admin app, adding the **Assign Admins** step before Review. | **Approved (2026-12-26)** |
| **C-04** | **Player transfer screen** vs. out-of-scope marketplace. | `SOURCE_OF_TRUTH (1).md` §20 excludes "Player transfer marketplace". Stitch `player_transfer` is actually an **admin-only mid-season squad reassignment** with committee note, squad-cap check, and note that past stats stay with the original team. | Keep any **transfer marketplace** strictly **out of scope**. Treat **admin-only intra-tournament roster reassignment** as a **deferred v1.1 optional feature** (keep `team_players` schema ready with effective dates/status so it can be added without breaking history). | **Approved (2026-12-26)** |
| **C-05** | **Offline scoring / sync states** vs. deferred requirement. | `SOURCE_OF_TRUTH (1).md` §22 defers offline scoring/sync. Stitch `global_empty_offline_sync_states` bundles required empty/skeleton/reconnect states alongside "Offline Scoring · 4 balls saved locally". | Build **loading skeletons, empty states, and network disconnect/retry banners** in v1. Defer **offline scoring queue & conflict sync**; include an `idempotency_key` column on `deliveries` in Phase 2 so safe offline/retry support is future-proof. | **Approved (2026-12-26)** |
| **C-06** | **Platform wording** (`Android and iOS` vs. Android only). | `SOURCE_OF_TRUTH (1).md` §21 confirms **Android only** for initial delivery; `pcl_design_system.md` mentions "Android and iOS". | Keep **Android** as the sole confirmed release & QA target. Update the design-system header text only after approval (Flutter remains cross-platform capable if iOS is approved later). | **Approved (2026-12-26)** |
| **C-07** | **Document numbering & phrasing drift** across the 3 SoT docs. | `SOURCE_OF_TRUTH (1).md`: duplicate `## 21.` and line 564 "one unified application". `TECHNICAL_ARCHITECTURE (1).md`: duplicate `## 6.`, misplaced `4.2–4.4` and `9.1–9.5`. `DEVELOPMENT_PROGRESS (1).md` §6 leaves core stack as "Open" despite §11 approval. | Standardize section numbering, replace "one unified application" with "one unified platform (three separate Android apps)", sync `DEVELOPMENT_PROGRESS (1).md` §6 with §11, and preserve ` (1)` filenames until a separate rename is requested. | **Approved (2026-12-26)** |

---

## Part B — Open TBD Technology Stack Decisions (Recommendations & Trade-offs)

Core stack already **APPROVED** (unchanged): **Flutter + Dart** (3 Android apps) · **NestJS + Node.js + TypeScript** · **PostgreSQL** · **WebSockets**.

### 1. ORM / Database Access & Migrations (**Approved: Prisma — 2026-12-26**)

| Option | Pros | Cons |
|---|---|---|
| **Prisma** (**Recommended**) | Best-in-class schema readability, typed client, smooth NestJS DX, strong migration tooling, great AI-assisted velocity. | Some PostgreSQL-specific features (partial unique indexes, complex `CHECK` constraints, recursive CTEs) need raw SQL inside migrations; slightly heavier runtime engine. |
| **Drizzle ORM** *(Strong Runner-Up)* | SQL-first, zero hidden query magic, tiny runtime, full native support for Postgres constraints/indexes/transactions. | More verbose schema definitions; smaller legacy NestJS ecosystem of plugins/examples. |
| **TypeORM** | Classic NestJS default integration (`@nestjs/typeorm`). | Decorator-heavy, weaker strict typing, historically drift-prone auto-sync/migrations. |

**Recommendation:** **Prisma** with explicit PostgreSQL `CHECK` / partial unique constraints added in SQL migrations where required (especially for scoring `deliveries` and tournament scoping). **Alternative:** Approve **Drizzle ORM** if the team prefers direct SQL-first control.

### 2. Authentication & Session Strategy (**Approved: Self-hosted NestJS Auth — 2026-12-26**)

| Option | Pros | Cons |
|---|---|---|
| **Self-hosted NestJS Auth (Argon2id + short-lived JWT + DB-backed rotating refresh tokens)** (**Recommended**) | Zero vendor lock-in, full control over Super Admin / Tournament Admin lifecycle & per-tournament revocation, PostgreSQL single source of truth, clean account-free spectator model. | Team owns password reset, lockout/rate limiting, and token rotation implementation & security tests. |
| **Managed IdP (Firebase Auth / Auth0 / Cognito)** | Managed reset/MFA out of the box. | Splits identity from PostgreSQL RBAC tables, adds vendor dependency & ongoing cost, complicates offline/CI integration tests. |

**Recommendation:** **Self-hosted NestJS Auth** using `argon2` (`argon2id`) password hashing, 15-minute signed JWT access tokens, hashed rotating refresh tokens in PostgreSQL, strict rate limiting, and immediate session revocation on admin deactivation.

### 3. WebSocket Adapter & Real-Time Layer (**Approved: Socket.IO — 2026-12-26**)

| Option | Pros | Cons |
|---|---|---|
| **Socket.IO (`@nestjs/platform-socket.io`)** (**Recommended**) | Built-in room broadcasting (`match:{id}`), auto-reconnection, acknowledgements, heartbeat, easy Redis pub/sub scaling later, mature Dart package (`socket_io_client`). | Slightly larger wire protocol overhead than raw WebSockets. |
| **Native WS (`@nestjs/platform-ws`)** | Minimal overhead, standard protocol (`web_socket_channel`). | Must manually build rooms, heartbeats, reconnect backoff, and multi-instance fan-out. |

**Recommendation:** **`@nestjs/platform-socket.io`** with event envelopes defined in `docs/DOMAIN_RULES.md` (`eventId`, `sequenceNo`, `occurredAt`) and REST snapshot reconciliation on reconnect.

### 4. Flutter State Management (**Approved: Riverpod — 2026-12-26**)

| Option | Pros | Cons |
|---|---|---|
| **Riverpod (`flutter_riverpod`)** (**Recommended**) | Excellent async state (`AsyncValue`) for REST + WebSocket streams, minimal boilerplate for complex live-scoring & admin forms, easy mocking/testing across shared packages, no `BuildContext` coupling. | Requires consistent team convention around providers vs notifiers. |
| **Bloc (`flutter_bloc`)** | Very strict explicit event/state logs, familiar to larger enterprise Flutter teams. | High boilerplate across 58 screens and rapid scoring UI. |

**Recommendation:** **Riverpod** (paired with `go_router` for declarative role-specific routing and `freezed`/`json_serializable` or Dart 3 sealed classes/DTOs for immutable models).

### 5. Remaining Infrastructure & Service Providers (`TBD` — Defer Lock Until Needed)

| Layer | Leading Recommendation to Evaluate | When Needed |
|---|---|---|
| **Hosting + Managed PostgreSQL** | **PostgreSQL host approved (2026-12-26):** **Supabase** (managed PostgreSQL only; NestJS/Prisma sole connector; Flutter never connects directly). **API hosting approved (2026-12-29):** **Railway** (persistent NestJS + Socket.IO WebSockets + HTTPS domain; `Dockerfile.api` + `railway.json`). | Phase 2 (DB) / Phase 3 (API) |
| **File / Media Storage** | Cloudflare R2 or Google Cloud Storage (S3-compatible signed uploads, CDN delivery for team/player images) | Phase 5 |
| **Live Streaming & Replays** | Mux or Cloudflare Stream (managed ingest, HLS adaptive playback, automatic VOD replay recording) | Phase 11 |
| **Push Notifications** | Firebase Cloud Messaging (FCM) using **topic subscriptions** (`match_{id}`, `tournament_{id}`) so spectators never need accounts | Phase 11 |
| **BN / EN Voice-to-Text** | Evaluate on-device Android speech recognition first; benchmark Bangla accuracy before adding a paid cloud STT fallback | Phase 9 |
| **Observability** | `pino` structured JSON logs (NestJS) + Sentry error tracking (API + Flutter) + `/health` & `/ready` probes | Phase 3 / 12 |
| **Testing Stack** | Backend: Jest (unit/integration) + Supertest (API/security); Flutter: `flutter_test` + `mocktail` + `integration_test`; Static preview: `playwright-cli` | Phase 3 / 6 / 8 |

---

## Part C — Proposed Monorepo Layout & Android Package Identities

Recommended layout (boundary READMEs created; app/API code deferred until Phase 2+):

```text
PCL/
├── AGENTS.md                        # Canonical AI agent instructions
├── README.md                        # Repository entry overview
├── .env.example                     # Placeholder-only env template
├── .gitignore                       # Secrets, keystores, build artifacts
├── .github/
│   └── PULL_REQUEST_TEMPLATE.md     # Quality, security & SoT checklist
├── source_of_truth/                 # Canonical specs (preserve filenames until approved)
├── reference/                       # Read-only Google Stitch exports (58 screens)
├── docs/                            # Engineering rules, Phase 0 guide & Phase 1 ADR
├── scripts/                         # Verification scripts (check-env.mjs)
├── apps/                            # [Phase 8–10] 3 independent Flutter Android apps
│   ├── super_admin/                 # Approved applicationId: com.pcl.superadmin
│   ├── tournament_admin/            # Approved applicationId: com.pcl.tournamentadmin
│   └── spectator/                   # Approved applicationId: com.pcl.spectator
├── packages/                        # [Phase 8] Shared Dart packages (Dart pub workspaces / Melos)
│   ├── pcl_design_system/           # Modern Sports Hybrid tokens, themes, widgets
│   ├── pcl_localization/            # EN + BN centralized ARB localization
│   ├── pcl_domain/                  # Shared entities & read-only contracts (NOT scoring authority)
│   └── pcl_api_client/              # Typed REST + WebSocket client
├── backend/
│   └── api/                         # [Phase 3–7] NestJS modular API (sole DB boundary)
├── database/                        # [Phase 2] Migrations, ERD, dev-only seed scripts
└── tests/                           # [Phase 6+] Cross-layer scoring fixtures & contract tests
```

> **Preview Wrapper Note:** Root `server.js` + `package.json` serve the static Stitch design preview on port `3000`. Move them to `tools/stitch_preview/` only **after** approval so root `package.json` does not collide with `backend/api/package.json`.

---

## Part D — Git & GitHub Foundation

- Local Git repository initialization: `git init -b main` (using root `.gitignore` so `.env`, `node_modules/`, Android keystores, and build artifacts are never staged).
- Recommended branch strategy: `main` (protected, PR-only) + short-lived feature branches (`feat/phase2-schema`, `feat/scoring-engine`, `fix/...`) + conventional commits.
- Required GitHub Actions CI workflows (to add once `backend/api` and `apps/*` are scaffolded):
  1. `repo-check`: `npm run lint` + `npm run check:env`
  2. `backend-ci`: lint, `tsc --noEmit`, unit tests, Postgres service integration tests
  3. `flutter-ci`: `dart format --set-exit-if-changed`, `flutter analyze`, `flutter test`, Android debug APK build

---

## Part E — Phase 2 Exit/Entry Gate Status

1. **Conflicts `C-01`–`C-07`:** **Approved (2026-12-26)** — proposed resolutions accepted.
2. **ORM:** **Approved (2026-12-26)** — **Prisma** (with explicit PostgreSQL `CHECK` / partial unique constraints in SQL migrations).
3. **Auth & WebSockets:** **Approved (2026-12-26)** — **Self-hosted NestJS Auth** (`argon2id` + 15-min JWT + hashed rotating refresh tokens) & **`@nestjs/platform-socket.io`**.
4. **Flutter State & Android App IDs:** **Approved (2026-12-26)** — **Riverpod** (+ `go_router`) & `com.pcl.{superadmin,tournamentadmin,spectator}`.
5. **PostgreSQL Target for Phase 2:** **Approved (2026-12-26)** — **Supabase (managed PostgreSQL host only)**. Connect exclusively from NestJS via Prisma (`DATABASE_URL` + connection pooling `DIRECT_URL` for migrations); keep Auth self-hosted in NestJS and never expose Supabase DB credentials to Flutter.
