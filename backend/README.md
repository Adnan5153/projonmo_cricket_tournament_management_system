# `backend/` — Shared NestJS API (`backend/api/`)

> **Status:** Planned (Phases 3–7). Not yet scaffolded — awaiting Phase 1 approval of ORM, Auth, and WebSocket adapter (`docs/ADR_PHASE_1.md`).

Single trusted backend boundary for all three Flutter apps:
- Owns authentication, RBAC, tournament scoping, DTO validation, audit logs, and PostgreSQL access.
- Houses the **authoritative cricket scoring engine** (transactional delivery processing + deterministic recalculation).
- Broadcasts backend-confirmed events via WebSockets (`docs/DOMAIN_RULES.md`).

Planned module domains: `auth`, `users`, `tournaments`, `assignments`, `teams`, `players`, `groups`, `qualifications`, `fixtures`, `match-setup`, `scoring`, `commentary`, `scorecards`, `results`, `statistics`, `broadcasts`, `notifications`, `media`, `audit`, `health`.
