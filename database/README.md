# `database/` — PostgreSQL Schema, Migrations & Dev Seeds

> **Status:** Planned (Phase 2). No production tables or migrations exist yet — awaiting ORM decision and database target confirmation (`docs/ADR_PHASE_1.md`).

Rules:
- Only `backend/api` connects to PostgreSQL. Flutter apps never connect directly or embed DB credentials.
- Every tournament-owned entity must enforce `tournament_id` traceability and referential integrity.
- Scoring writes and delivery corrections execute in atomic transactions.
- Include `idempotency_key` on deliveries to prevent duplicate events (and prepare for future offline retry support).
- Seed scripts are **development/test only** and must never contain real credentials.
