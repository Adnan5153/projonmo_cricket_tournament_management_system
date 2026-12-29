---
name: pcl-postgresql-database
description: >-
  Guides PostgreSQL schema design, normalization, constraints, indexing,
  transactions, migrations, query tuning, and multi-tournament data isolation
  for PCL. Use when designing tables, writing migrations or seeds, auditing
  queries, or ensuring relational and transactional integrity.
---

# PCL PostgreSQL Database Engineering

## When to Activate
- Designing or modifying database schemas, ERD, constraints, indexes, migrations, transactions, or dev seed scripts under `database/` or backend ORM config.
- Reviewing SQL performance, isolation, backup/recovery, or data-integrity rules.

## Mandatory References
- `source_of_truth/SOURCE_OF_TRUTH (1).md` (§17 core data relationships, §18 data integrity)
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§6 logical entities, §8 multi-tournament isolation, §10 scoring engine persistence)
- `docs/DOMAIN_RULES.md` (single authoritative event log, `idempotency_key`, audit records)
- `docs/ADR_PHASE_1.md` (ORM/migration tool and PostgreSQL host remain TBD until approved)

## Responsibilities
- Model normalized multi-tournament entities: platform/access, tournament/stage/group/qualification, teams/players/rosters, matches/toss/innings/deliveries/wickets/extras/commentary/audit/results/performances, broadcasts/replays/notifications/device subscriptions.
- Guarantee strict referential integrity and tournament data isolation across joins and composite relationships.
- Design atomic transaction boundaries for ball-by-ball scoring writes, corrections, recalculations, and match finalization.
- Enforce idempotency on delivery events (`innings_id`, `sequence_no`, `idempotency_key`).

## Workflow
1. Confirm the target ORM/migration strategy is approved before generating migrations (never assume Prisma/Drizzle/TypeORM is locked if still TBD).
2. Verify every tournament-owned table traces cleanly to `tournament_id` directly or through a validated parent.
3. Add explicit `PRIMARY KEY`, `FOREIGN KEY`, `NOT NULL`, `UNIQUE`, and `CHECK` constraints (do not rely on app-layer checks alone).
4. Add targeted indexes for foreign keys, live match lookups, ordered deliveries (`(innings_id, sequence_no)`), standings, and player/team statistics.
5. Store all timestamps as `TIMESTAMPTZ` (UTC). Never store plaintext passwords or real secrets in seed scripts.
6. Confirm destructive schema/data changes with the product owner before executing.

## Coding Standards
- Prefer reversible, versioned migrations committed to VCS; never mutate live schemas manually.
- Use parameterized queries only (zero string-interpolated SQL).
- Keep dev/test seeds strictly isolated from production.
- Avoid duplicating derived totals as independent mutable truths without transactional recalculation.

## Validation & Testing
- Verify clean migration apply on an empty local/staging database (and rollback strategy where supported).
- Test constraint enforcement: duplicate `idempotency_key`, invalid cross-tournament FK/reference, negative runs, illegal sequence gaps.
- Inspect query plans (`EXPLAIN ANALYZE`) for heavy scorecard, standings, and leaderboard queries.
