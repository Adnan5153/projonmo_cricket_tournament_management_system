# PCL — Phase 2 Database Schema & Migration Plan (Draft for Review)

**Status:** Applied & Verified on Supabase `pcl-dev` (2026-12-26)  
**Date:** 2026-12-26  
**Target Supabase Project:** `pcl-dev` (`olwoobyaixqsmppbgsxz`, region `ap-southeast-1`, PostgreSQL `17.12`)
**Migration Applied:** `20261226000000_init_pcl_schema` (`database/prisma/migrations/20261226000000_init_pcl_schema/migration.sql`)

---

## 1. Files Prepared for Review

- [schema.prisma](./prisma/schema.prisma) — 29 normalized tables across 6 PCL domains using Prisma + PostgreSQL UUID PKs and `TIMESTAMPTZ` UTC timestamps.
- [constraints_and_rls.sql](./prisma/constraints_and_rls.sql) — DB-layer `CHECK` constraints, partial unique indexes, and **Supabase RLS lock-down** (zero anon/authenticated policies).

---

## 2. Table Inventory (29 Tables)

| Domain | Tables |
|---|---|
| Identity, Access & Audit | `users`, `refresh_tokens`, `permissions`, `tournament_admin_assignments`, `admin_permission_assignments`, `audit_events` |
| Tournament Structure | `tournaments`, `tournament_stages`, `groups`, `group_teams`, `qualification_selections`, `announcements` |
| Teams & Players | `teams`, `players`, `team_players` *(supports future v1.1 effective-dated reassignment per C-04)* |
| Matches & Setup | `matches`, `tosses`, `playing_xi_entries`, `innings` |
| Authoritative Scoring Engine | `deliveries`, `wickets`, `manual_score_adjustments`, `commentaries`, `match_results`, `player_match_performances` |
| Media & Notifications | `broadcasts`, `replays`, `notification_events`, `device_subscriptions` *(account-free!)* |

---

## 3. Key Architecture & Security Guarantees

1. **Physical Multi-Tournament Isolation (Composite FKs):**
   - `tournament_stages`, `groups`, `teams`, and `matches` expose `UNIQUE (id, tournament_id)`.
   - `group_teams`, `qualification_selections`, `matches`, `tosses`, `playing_xi_entries`, `innings`, and `match_results` reference `(entity_id, tournament_id)` — making it **impossible at the PostgreSQL level** to attach a team/group/stage from Tournament A into Tournament B.
2. **Supabase PostgREST Lock-Down (RLS):**
   - Every table enables `ROW LEVEL SECURITY` with **zero public policies**, blocking direct Supabase client/`anon` reads or writes.
   - Only the **NestJS backend (via Prisma)** connects using server-side credentials.
3. **Authoritative Scoring & Audit Integrity:**
   - Ordered `deliveries` with `UNIQUE (innings_id, idempotency_key)` and partial unique index on active `(innings_id, sequence_no)`.
   - `manual_score_adjustments` kept strictly separate from `deliveries` (never fabricates ball-by-ball history).
   - `innings` projection counters (`total_runs`, `total_wickets`, `legal_balls`, extras breakdown, `version`) guarded by `CHECK` constraints and recomputed transactionally.
4. **Refresh Token Family Rotation:**
   - `refresh_tokens` stores only SHA-256 `token_hash` + `family_id` for reuse detection and immediate revocation on admin deactivation.

---

## 4. Confirmed Design Decisions (2026-12-26)

1. **Player Identity Scope:** **Confirmed** — `players` are reusable across tournaments, linked through `team_players (tournament_id, team_id, player_id)`.
2. **`device_subscriptions` uniqueness:** **Confirmed** — `@@unique([device_token, topic])` allows one Android device to follow multiple matches/tournaments simultaneously.

## 5. Verification Evidence (`pcl-dev`, 2026-12-26)

- `apply_migration` (`init_pcl_schema`): `{"success":true}`
- Verified counts via SQL: `tables=29`, `rls_enabled=29`, `enums=17`, `check_constraints=19`, `partial_unique_indexes=4`
- Security advisor (`get_advisors` `security`): `0` errors/warnings; `INFO: rls_enabled_no_policy` × 29 *(intentional — NestJS/Prisma is the sole DB boundary)*
- Performance advisor (`get_advisors` `performance`): `INFO: unindexed_foreign_keys` × 47 (review covering indexes before Phase 12 load testing), `INFO: unused_index` × 28 *(expected on empty DB)*

Next step: **Phase 3 (NestJS Backend Foundation)** + dev-only seed script (`permissions` catalog + sample tournament/teams).
