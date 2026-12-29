# AGENTS.md — Projonmo Cricket League (PCL)

Canonical persistent instructions for AI coding agents working in this repository.
Do not duplicate the full product specification here; read the source-of-truth files before making architectural or implementation decisions.

## 1. Mandatory Pre-Task Reading

Before planning or editing code, inspect:

1. `source_of_truth/SOURCE_OF_TRUTH (1).md` — Canonical product definition, roles, scope, and conflict priority.
2. `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` — Approved core stack, system boundaries, logical entities, and **TBD** decisions.
3. `source_of_truth/DEVELOPMENT_PROGRESS (1).md` — Verified implementation reality and feature status tracker.
4. `docs/DOMAIN_RULES.md` — Cricket scoring invariants, RBAC/isolation checklist, and WebSocket event contracts.
5. `reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/pcl_design_system.md` — Visual tokens, typography (`Inter` + `Noto Sans Bengali`), and Modern Sports Hybrid guidelines.

> Current filenames contain ` (1)`. Do not rename or delete files under `source_of_truth/` or `reference/` without explicit product-owner approval.

## 2. Conflict Priority

1. Explicit new instruction from the product owner.
2. `source_of_truth/SOURCE_OF_TRUTH (1).md`.
3. `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (approved architecture).
4. `reference/...` Google Stitch designs (visual/UX reference only — NOT proof of implemented backend logic).
5. AI suggestions or assumptions.

If documents conflict, stop and report the exact disagreement. Do not silently pick a side.

## 3. Approved Technology Stack (Do Not Replace)

| Layer | Approved Technology | Status |
|---|---|---|
| Mobile apps (3 separate Android APKs) | Flutter + Dart | Approved (not yet scaffolded) |
| Backend API | NestJS + Node.js + TypeScript | Approved (not yet scaffolded) |
| Database | PostgreSQL | Approved (not yet provisioned) |
| Real-time transport | WebSockets | Approved (not yet implemented) |

**Still TBD (never assume selected without approval):** ORM/data-access library, authentication provider/strategy, WebSocket library/adapter, hosting/deployment, media/file storage, live streaming/replay provider, push notification provider, speech-to-text provider, analytics/monitoring, and automated test frameworks.

## 4. Non-Negotiable Architecture Rules

- **Three separate Android applications:** `PCL Super Admin`, `PCL Tournament Admin`, and `PCL Spectator`. Separate entry points and Android application IDs. Never merge them into one app with a role switcher.
- **No direct DB access from Flutter:** All three clients talk only to the NestJS API / WebSockets. NestJS is the sole layer connecting to PostgreSQL.
- **Authoritative backend scoring engine:** Delivery events, recalculations, scorecards, and match results are computed authoritatively on the server inside database transactions. Client state is never trusted.
- **Public, account-free spectator access:** Spectators browse, follow live scores, watch available broadcasts/replays, and inspect stats without registration or login.
- **Multi-tournament isolation:** Every tournament-scoped record traces to its tournament. Validate assignment and permissions on the backend for every protected action; never trust client-supplied `tournamentId` alone.
- **Manual qualification:** Initial format is `Group Stage -> Knockout Stage -> Final` with manual group assignment and manual qualification. Do not replace with automatic qualification.
- **Localization & Themes:** English + Bangla (centralized resources, `Inter` + `Noto Sans Bengali`) and Light + Dark themes across all three apps.

## 5. Security & Hygiene Rules

- Never hardcode secrets, API keys, DB credentials, or Android signing keys. Use environment variables; keep `.env` uncommitted.
- Never store plaintext passwords. Use a secure password-hashing algorithm.
- Validate all inputs on the server (DTO validation) and return safe responses without leaking admin-only fields.
- Never grant unrestricted database write access to inspection tools or AI agents; require explicit approval for destructive SQL/migrations.
- Record audit events for score corrections, manual adjustments, and administrative permission changes.

## 6. Reference Preview & Verification Rules

- The current root `server.js` serves the static Google Stitch HTML reference designs (`reference/...`) on port `3000`. It is a **design preview only**, not the production NestJS backend.
- Run `npm run lint` and `npm run check:env` to verify syntax and repository integrity.
- Never claim a feature is **Complete**, built, or tested unless it was actually implemented and verified with recorded command/test evidence.
- Update `source_of_truth/DEVELOPMENT_PROGRESS (1).md` only after verified implementation and testing.

## 7. Incremental Working Protocol

Before coding any feature, explicitly confirm:
1. Target app (`super_admin` / `tournament_admin` / `spectator`) or shared package.
2. Affected NestJS modules and REST/WebSocket contracts.
3. Affected PostgreSQL tables, constraints, and migration impact.
4. Authorization scope (public / assigned tournament admin + permission / super admin).
5. Required unit, integration, and security tests.
6. Documentation updates needed.

## 8. Antigravity Modular Rules & Specialized Skills

Project-scoped Antigravity customizations live under `.agents/`:

- **Rules (`.agents/rules/`):** `security-rules.md` (`always_on`), plus `model_decision` rules for `project-overview.md`, `architecture-rules.md`, `coding-standards.md`, and `testing-rules.md`.
- **Skills (`.agents/skills/`):** `pcl-flutter-engineering`, `pcl-nestjs-backend`, `pcl-postgresql-database`, `pcl-cricket-scoring-domain`, `pcl-stitch-to-flutter`, `pcl-api-realtime-integration`, `pcl-security-engineering`, `pcl-testing-qa`, and `pcl-devops-infrastructure`.

Verify integrity with `node scripts/verify-agent-setup.mjs`.

