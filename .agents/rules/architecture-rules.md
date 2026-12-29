---
description: PCL architecture boundaries, approved stack constraints, TBD decision guardrails, and conflict priority. Load when designing modules, APIs, schemas, or client architecture.
trigger: model_decision
---

# PCL Architecture Rules

## Approved Core Stack (Do Not Replace)
- **Mobile:** Flutter + Dart (3 independent Android apps; separate entry points & Android `applicationId`s).
- **Backend:** NestJS + Node.js + TypeScript (modular monolith API).
- **Database:** PostgreSQL (sole central persistent store).
- **Real-Time:** WebSockets (backend-confirmed event broadcast).

## Approved Phase 1 Decisions (2026-12-26)
- **ORM / Migrations:** Prisma (add explicit PostgreSQL `CHECK` / partial unique constraints via SQL migrations).
- **Authentication:** Self-hosted NestJS Auth (`argon2id` + 15m JWT + hashed rotating refresh tokens in PostgreSQL + rate limiting + immediate revocation).
- **WebSocket Adapter:** `@nestjs/platform-socket.io` (with `eventId`, `sequenceNo`, `occurredAt` envelopes and REST snapshot reconciliation on reconnect).
- **Flutter State & Routing:** Riverpod (`flutter_riverpod`) + `go_router`.
- **Android `applicationId`s:** `com.pcl.superadmin`, `com.pcl.tournamentadmin`, `com.pcl.spectator`.
- **PostgreSQL Hosting Target:** Supabase (managed PostgreSQL host **only**). NestJS via Prisma is the sole database connector; never connect Flutter directly to Supabase/PostgreSQL, and keep auth self-hosted in NestJS.
- **Conflicts `C-01`–`C-07`:** Approved resolutions recorded in `docs/ADR_PHASE_1.md` (4-tab SoT navs, Super Admin only tournament creation, player transfer marketplace out of scope, offline scoring deferred with `idempotency_key` schema prep, Android-only target).

## Unapproved / TBD Choices (Never Assume Selected)
Do not finalize or present as approved without explicit product-owner sign-off: backend/API hosting, media/file storage, live streaming/replay provider, push notifications, voice-to-text provider, observability, or automated test framework choices. See `docs/ADR_PHASE_1.md`.

## System Boundaries
- **No direct DB access from Flutter:** Only NestJS connects to PostgreSQL.
- **No role-switcher merge:** Never combine Super Admin, Tournament Admin, and Spectator into one APK.
- **No privileged admin logic in Spectator APK:** Keep role-specific workflows isolated to the matching app.
- **Authoritative backend scoring engine:** Delivery events, edits, recalculations, scorecards, NRR, and match results are computed atomically inside NestJS PostgreSQL transactions.
- **Multi-tournament isolation:** Every tournament-owned entity must trace to a `tournament_id` and validate ownership server-side.
- **Provider abstraction:** Wrap streaming, storage, notifications, and STT behind interfaces so providers stay swappable.
- **Design vs. Reality:** Google Stitch HTML/PNG files in `reference/` are visual references only — never evidence of working backend logic or completed features.
- **Conflict handling:** Follow priority in `AGENTS.md` §2. When documents disagree (e.g., `C-01`–`C-07` in `docs/ADR_PHASE_1.md`), report the conflict explicitly rather than silently choosing.
