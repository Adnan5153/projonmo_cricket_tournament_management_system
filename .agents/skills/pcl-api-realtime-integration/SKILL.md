---
name: pcl-api-realtime-integration
description: >-
  Defines and verifies REST API conventions, DTO contracts, pagination, auth
  token handling, WebSocket event envelopes, ordering/deduplication, reconnect
  snapshots, and Flutter-to-NestJS integration for PCL. Use when building or
  connecting API endpoints or real-time live match updates.
---

# PCL API & Real-Time Integration

## When to Activate
- Designing or integrating REST API routes, request/response contracts, error shapes, pagination, token refresh, or WebSocket real-time match/commentary/broadcast updates between NestJS and Flutter.

## Mandatory References
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§11 real-time updates, §16 API boundaries)
- `docs/DOMAIN_RULES.md` (§3 WebSocket event contract baseline)
- `docs/ADR_PHASE_1.md` (WebSocket adapter & auth flow remain TBD until approved)

## Responsibilities
- Maintain consistent REST conventions: resource-oriented routes, explicit API versioning, DTO validation, standard error payloads, cursor/page pagination, and idempotency keys for scoring commands.
- Maintain typed client-server contracts (OpenAPI-backed once NestJS is scaffolded) shared cleanly into `packages/pcl_api_client/`.
- Guarantee reliable WebSocket delivery with per-match (`match:{matchId}`) and per-tournament (`tournament:{tournamentId}`) rooms.

## WebSocket Contract Rules
- Required envelope fields: `eventId` (unique), `eventType`, `matchId`, `tournamentId`, `sequenceNo`, `occurredAt` (ISO-8601 UTC), `payload`.
- Core event types: `match.status_changed`, `delivery.recorded`, `delivery.corrected`, `innings.changed`, `wicket.recorded`, `commentary.published`, `match.finalized`, `broadcast.status_changed`.
- Clients deduplicate by `eventId`, detect sequence gaps via `sequenceNo`, and fetch the authoritative REST match snapshot after reconnect.
- **Trust boundary:** WebSockets broadcast backend-confirmed events only; mutations go through validated, authorized, idempotent backend commands.

## Workflow
1. Confirm endpoint/event contract, auth scope (public read-only vs assigned admin vs Super Admin), and error codes first.
2. Document exact request/response schemas and WebSocket payloads (OpenAPI + contract doc).
3. Implement backend validation, idempotency handling, and post-commit event emission (never emit WebSocket events before DB transaction commits!).
4. Implement Flutter API client handling timeouts, retries (idempotent reads/commands only), token refresh for Admin apps, and reconnect snapshot sync.
5. Verify Spectator client never sends auth tokens to browse public resources and never subscribes to admin-only channels.

## Validation & Testing
- Contract tests comparing backend responses/event envelopes to Flutter deserializers.
- Tests for duplicate `eventId` handling, out-of-order `sequenceNo`, dropped connection + snapshot recovery, 401/403/404/409/429 handling.
