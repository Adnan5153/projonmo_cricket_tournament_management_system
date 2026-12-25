# PCL — Phase 0 Setup Guide

Companion engineering guide for **Projonmo Cricket League (PCL)**. Captures verified audit findings, conflicts awaiting product-owner clarification, AI skills mapping, MCP evaluation, proposed monorepo layout, and the Phase 1–12 development sequence.

---

## 1. Document & Design Conflicts Register (Action Required)

Resolve these before starting Phase 1 implementation:

| # | Conflict / Drift | Sources | Impact | Decision Needed |
|---|---|---|---|---|
| C-01 | **Tournament Admin bottom navigation** differs: SoT specifies `Dashboard / Matches / Teams / More`; Stitch `admin_dashboard` shows `Dashboard / Tournaments / Profile`. | `SOURCE_OF_TRUTH (1).md` §3 vs `reference/.../admin_dashboard/code.html` | Navigation shell & IA | Confirm 4-tab SoT navigation (recommended per conflict priority). |
| C-02 | **Super Admin bottom navigation** differs: SoT specifies `Overview / Tournaments / Admins / More`; Stitch `super_admin_dashboard` shows `Home / Leagues / Admins / Logs / Settings`. | `SOURCE_OF_TRUTH (1).md` §3 vs `reference/.../super_admin_dashboard/code.html` | Navigation shell & IA | Confirm 4-tab SoT vs 5-tab Stitch nav. |
| C-03 | **Tournament creation scope:** SoT §2.1–2.2 limits creation to Super Admin, but Stitch includes both `create_tournament` (Admin) and `super_admin_create_edit_tournament` (Super Admin). | `SOURCE_OF_TRUTH (1).md` §2.1–2.2 vs Stitch screens | RBAC & API permissions | Confirm whether Tournament Admins can ever create tournaments (default: Super Admin only). |
| C-04 | **Player transfer screen:** SoT §20 lists "Player transfer marketplace" as out of scope, but Stitch includes `player_transfer` (`Player Transfer — PCL Admin`). | `SOURCE_OF_TRUTH (1).md` §20 vs Stitch `player_transfer` | Data model & roster rules | Clarify whether this is an internal admin-only roster move or out of scope. |
| C-05 | **Offline sync states:** SoT §22 defers offline scoring/sync; Stitch includes `global_empty_offline_sync_states`. | `SOURCE_OF_TRUTH (1).md` §22 vs Stitch screen | Scoring engine complexity | Keep empty/network-error states now; defer offline scoring queue unless approved. |
| C-06 | **Platform wording:** `pcl_design_system.md` mentions "Android and iOS", while SoT §21 confirms Android only for initial delivery. | `pcl_design_system.md` vs `SOURCE_OF_TRUTH (1).md` §21 | Scope & QA targets | Treat Android as the sole confirmed release target. |
| C-07 | **Doc phrasing & numbering:** `SOURCE_OF_TRUTH (1).md` has two `## 21.` sections and says "in one unified application" (line 564); `TECHNICAL_ARCHITECTURE (1).md` has two `## 6.` headings, `4.2–4.4` under `## 5`, and `9.1–9.5` under `## 10`; `DEVELOPMENT_PROGRESS (1).md` §6 leaves core stack as "Open" despite §11 marking it approved. | All 3 SoT docs | Clarity only | Clean up numbering when next approved for doc edits. |

---

## 2. AI Skills Strategy (No Redundancy)

| Skill | Delivery Mechanism | Rationale |
|---|---|---|
| **A. Flutter Development** | Project instruction (`AGENTS.md`) + Flutter/Dart docs MCP (external IDE) | Flutter SDK is absent here; rules belong in instructions + live docs lookup when building locally. |
| **B. NestJS Backend Engineering** | Project instruction (`AGENTS.md`) + Context7/Docs MCP | Ensures consistent modular architecture, DTO validation, guards, and WS gateways. |
| **C. PostgreSQL Architecture** | Project instruction + read-only PostgreSQL MCP (external/staging) | Schema rules live in docs; live inspection needs controlled read-only DB access. |
| **D. Cricket Domain Logic** | Dedicated reference doc (`docs/DOMAIN_RULES.md`) | Critical PCL-specific scoring invariants, edge cases, and recalculation rules. |
| **E. API & WebSocket Integration** | Reference doc (`docs/DOMAIN_RULES.md`) + OpenAPI/Swagger (Phase 3) | Keep typed event/API contracts canonical once NestJS is scaffolded. |
| **F. UI/UX (Stitch → Flutter)** | Existing `reference/.../pcl_design_system.md` + Figma/Stitch references | Reuse Stitch tokens (`#16C784`, `#101B2D`, `#F04452`, `#F5A623`, `Inter`, `Noto Sans Bengali`). |
| **G. Security Engineering** | Project instruction (`AGENTS.md`) + `docs/DOMAIN_RULES.md` | RBAC, tournament isolation, DTO validation, secret hygiene, audit logs. |
| **H. Testing & QA** | `scripts/check-env.mjs` + future Jest/Flutter/Playwright suites | Node/TS checks run here; Flutter widget/APK tests require local/CI Android SDK. |
| **I. DevOps & Deployment** | Documentation + future CI/CD workflows (`.github/workflows/`) | Defer Docker/CI YAML until hosting, ORM, and Android signing strategy are approved. |

---

## 3. MCP Server Evaluation (Security-First)

> **Environment status:** Google AI Studio Build does **not** expose user-installed custom MCP servers inside this container. Configure these MCP servers only in a compatible external coding environment (e.g., VS Code + Copilot/Cline, Cursor, Claude Code, Gemini CLI).

| Category | Recommended Server / Source | PCL Purpose | Permissions | Credentials | Security Notes |
|---|---|---|---|---|---|
| **Filesystem** | `@modelcontextprotocol/server-filesystem` ([modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers)) | Scoped file reads/writes in local IDE | Read/write **only** inside `PCL/` root | None | Never grant access to home dir or signing keystores. |
| **Git** | `mcp-server-git` ([modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers)) | Local diffs, status, history inspection | Read/local repo operations | None | Require human review before commits/pushes to protected branches. |
| **GitHub** | Official GitHub MCP Server ([github/github-mcp-server](https://github.com/github/github-mcp-server)) | PRs, issues, code search on `Adnan5153/projonmo_cricket_tournament_management_system` | Scoped fine-grained PAT (`repo:read` + PR/issue write as needed) | Yes (PAT via env var) | Never commit PAT; avoid broad admin/delete scopes. |
| **PostgreSQL** | Official/maintained read-only Postgres MCP (e.g., `@modelcontextprotocol/server-postgres` note: archived upstream — prefer maintained read-only fork or `crystaldba/postgres-mcp` in restricted mode; verify maintenance before install) | Schema inspection & EXPLAIN plans | **Read-only DB role (`SELECT` only)** | Yes (`DATABASE_URL` via env var) | Never use superuser/write creds; require explicit approval for DDL/migrations. |
| **Docs / Context7** | Upstash Context7 ([upstash/context7](https://github.com/upstash/context7)) | Current Flutter, Dart, NestJS, PostgreSQL docs | Outbound HTTPS read-only | Optional API key | Prevents outdated API hallucinations across Flutter/NestJS versions. |
| **Playwright** | `@playwright/mcp` ([microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)) | Inspect Stitch HTML preview / future web docs | Browser sandbox (`localhost:3000`) | None | Pre-installed locally here as `playwright-cli` for automated checks. |
| **API Testing** | Bruno / Hoppscotch / Postman CLI or OpenAPI MCP (evaluate in Phase 3) | Validate NestJS REST endpoints & auth guards | HTTP client to dev/staging API | Test tokens via env | Never store real admin passwords in collections. |
| **Docker** | Defer (evaluate in Phase 2/12) | Local PostgreSQL container & API build | High (daemon socket = near-root) | Local daemon | Do **not** enable unrestricted Docker MCP unless strictly sandboxed. |

---

## 4. Proposed Monorepo Structure (Recommended — Not Created Yet)

```text
PCL/
├── AGENTS.md                        # Canonical AI agent instructions (created)
├── .env.example                     # Placeholder-only env template (created)
├── .gitignore                       # Secret, keystore, build exclusions (created)
├── source_of_truth/                 # Canonical docs (existing; preserve filenames until approved)
├── reference/                       # Read-only Google Stitch exports (existing)
├── docs/                            # Engineering guides & domain rules (created)
│   ├── PHASE_0_SETUP_GUIDE.md
│   └── DOMAIN_RULES.md
├── scripts/                         # Repo & env verification scripts (created)
│   └── check-env.mjs
├── apps/                            # [Phase 8–10] Three independent Flutter Android apps
│   ├── super_admin/                 # Separate entry point & applicationId
│   ├── tournament_admin/            # Separate entry point & applicationId
│   └── spectator/                   # Separate entry point & applicationId (no login required)
├── packages/                        # [Phase 1 / 8] Shared Dart packages (Melos / pub workspaces)
│   ├── pcl_design_system/           # Tokens, theme, widgets, Inter + Noto Sans Bengali
│   ├── pcl_localization/            # English + Bangla ARB/l10n resources
│   ├── pcl_domain/                  # Shared immutable entities & contracts
│   └── pcl_api_client/              # Typed REST + WebSocket client
├── backend/
│   └── api/                         # [Phase 3–7] NestJS modular backend (single DB boundary)
├── database/                        # [Phase 2] SQL/ORM migrations, seeds (dev only), diagrams
├── tests/                           # [Phase 6+] Cross-app scoring fixtures & API contract tests
└── .github/                         # [Phase 1+] PR template, CI workflows (Flutter + NestJS)
```

> **Note:** Move `server.js` + preview `package.json` under `tools/stitch_preview/` only **after** Phase 1 approval, so the root `package.json` does not collide with `backend/api/package.json`.

---

## 5. Open Architecture Decisions Register (All TBD)

| Decision | Options to Evaluate in Phase 1 | Status |
|---|---|---|
| ORM / Query Layer | Prisma vs Drizzle ORM vs TypeORM | **TBD** |
| Authentication | NestJS JWT + Argon2/bcrypt refresh tokens vs managed IdP | **TBD** |
| WebSocket Adapter | `@nestjs/platform-socket.io` vs `@nestjs/platform-ws` | **TBD** |
| Flutter State Management | Riverpod vs Bloc | **TBD** |
| Hosting & Managed PostgreSQL | Cloud Run / Railway / Render / Fly.io + Cloud SQL / Neon / RDS | **TBD** |
| Media & File Storage | S3-compatible / GCS / Cloudflare R2 | **TBD** |
| Live Streaming & Replays | Mux / Cloudflare Stream / LiveKit / Agora | **TBD** |
| Push Notifications | Firebase Cloud Messaging (topic-based for account-free spectators) | **TBD** |
| Voice-to-Text (BN + EN) | On-device Android speech recognition vs cloud STT API | **TBD** |
| Logging / Monitoring | Pino + Sentry / OpenTelemetry | **TBD** |

---

## 6. Recommended Development Sequence (Phase 1–12)

Maps directly onto Milestones 1–8 in `DEVELOPMENT_PROGRESS (1).md`:

1. **Phase 1 — Foundation & Decisions:** Resolve Conflicts C-01..C-07, initialize Git/GitHub, lock ORM/Auth/WS/State decisions, scaffold monorepo (`apps/`, `packages/`, `backend/api/`, `database/`).
2. **Phase 2 — PostgreSQL Schema & Migrations:** Multi-tournament isolated schema, constraints, indexes, transactional scoring tables, dev seed data.
3. **Phase 3 — NestJS Backend Foundation:** Modular structure, config validation, OpenAPI/Swagger, centralized error handling, health endpoint, structured logging.
4. **Phase 4 — Auth & RBAC:** Secure admin login, password hashing, refresh rotation, Super Admin vs Tournament Admin guards, per-tournament permission checks, audit log.
5. **Phase 5 — Tournament, Team, Player, Group & Fixture APIs:** CRUD, manual qualification, fixture scheduling, toss & match setup validation.
6. **Phase 6 — Authoritative Cricket Scoring Engine:** Event-sourced delivery processing, extras, wickets, overs/innings progression, corrections with deterministic recalculation, scorecards, results, Super Over, exhaustive unit tests.
7. **Phase 7 — WebSocket Real-Time Layer:** Match rooms, stable event IDs, sequence ordering, deduplication, reconnect snapshot endpoint.
8. **Phase 8 — PCL Super Admin App (Flutter Android):** Auth, overview, tournament CRUD, admin creation, assignments & permissions.
9. **Phase 9 — PCL Tournament Admin App (Flutter Android):** Tournament switcher, teams/players, groups/qualification, fixtures, toss/setup, fast live scoring, correction UI, BN/EN commentary & voice workflow, result finalization.
10. **Phase 10 — PCL Spectator App (Flutter Android):** Account-free browsing, home, live match center, commentary, scorecards, teams/players, standings, stats, EN/BN & light/dark verification.
11. **Phase 11 — Notifications & Broadcast Infrastructure:** Device-level topic subscriptions (no mandatory spectator login), live stream ingest/playback, replay metadata.
12. **Phase 12 — QA, Security Hardening & Release:** Integration/E2E tests, cross-tournament isolation tests, backup/restore drills, Android signing & release checklist.

---

## 7. Quality Gates

Before marking any feature **Complete**:
- `node scripts/check-env.mjs` passes (Phase 0–1)
- Backend: formatting, ESLint, `tsc --noEmit`, unit tests (100% pass on scoring engine edge cases), DB integration tests, auth/isolation security tests
- Flutter: `dart format --output=none --set-exit-if-changed`, `flutter analyze`, `flutter test`, Android debug/release APK build on a machine/CI with Flutter + Android SDK
- Documentation: update `source_of_truth/DEVELOPMENT_PROGRESS (1).md` with exact code path, test command, and verified result.
