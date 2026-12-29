---
name: pcl-nestjs-backend
description: >-
  Guides modular NestJS, Node.js, and TypeScript backend development for PCL's
  shared API server. Use when designing or implementing NestJS modules,
  controllers, services, DTO validation, guards, interceptors, WebSocket
  gateways, exception handling, or OpenAPI documentation.
---

# PCL NestJS Backend Engineering

## When to Activate
- Scaffolding or modifying `backend/api/` modules, REST endpoints, services, DTOs, guards, pipes, filters, interceptors, or WebSocket gateways.
- Defining API documentation, configuration validation, or backend unit/integration tests.

## Mandatory References
- `source_of_truth/SOURCE_OF_TRUTH (1).md` (§2 roles, §17–18 relationships/security, §21 core stack)
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§5.2 backend layer, §6 domain modules, §8–9 isolation/auth, §16 API boundaries)
- `docs/DOMAIN_RULES.md` (RBAC matrix, scoring invariants, WebSocket contract baseline)
- `docs/ADR_PHASE_1.md` (ORM, auth implementation, and WebSocket adapter remain TBD until approved)

## Responsibilities
- Build a clean modular monolith inside `backend/api/` covering PCL domains (`auth`, `users`, `tournaments`, `assignments`, `teams`, `players`, `groups`, `qualifications`, `fixtures`, `match-setup`, `scoring`, `commentary`, `scorecards`, `results`, `statistics`, `broadcasts`, `notifications`, `media`, `audit`, `health`).
- Serve as the **single trusted boundary** connecting to PostgreSQL.
- Enforce authentication, role checks, tournament assignment, granular permissions, and entity ownership on every protected endpoint.
- Wrap external providers (storage, streaming, notifications, STT) behind injectable interfaces/ports.

## Workflow
1. Confirm affected NestJS domain module, REST/WebSocket contract, auth scope, and DB impact before coding.
2. Check whether ORM, auth strategy, and WS adapter have been approved in `docs/ADR_PHASE_1.md` before adding those packages.
3. Define strict request/response DTOs with server-side validation; never expose raw entity internals or admin-only fields on public endpoints.
4. Keep controllers thin; place business logic and transaction boundaries in services/domain engines.
5. Apply global exception filtering, structured logging, config validation at startup, and OpenAPI docs for endpoints.
6. Record audit events for score corrections, manual updates, result finalization, and permission changes.

## Coding Standards
- Strict TypeScript (`strict: true`); avoid `any`.
- Separate domain errors from HTTP transport exceptions.
- Validate environment variables at boot; never hardcode secrets.
- Use consistent error envelopes and pagination for list endpoints.

## Validation & Testing
- ESLint + Prettier checks and `tsc --noEmit`.
- Unit tests for services/guards/domain logic.
- Integration/E2E API tests covering happy paths, invalid DTOs, 401/403 authorization failures, and cross-tournament isolation.
