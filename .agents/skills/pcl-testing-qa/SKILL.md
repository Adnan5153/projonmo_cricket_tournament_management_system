---
name: pcl-testing-qa
description: >-
  Plans and executes verification across Flutter unit/widget tests, NestJS unit
  and integration tests, PostgreSQL integrity tests, cricket scoring scenarios,
  WebSocket sync tests, security regression checks, and Android builds for PCL.
  Use when designing test plans, writing tests, or verifying readiness.
---

# PCL Software Testing & QA

## When to Activate
- Writing test plans or automated tests, validating bug fixes, verifying a milestone before updating `DEVELOPMENT_PROGRESS (1).md`, or running quality gates.

## Mandatory References
- `source_of_truth/DEVELOPMENT_PROGRESS (1).md` (status definitions & §9 completion evidence rules)
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§18 testing strategy)
- `docs/DOMAIN_RULES.md` (mandatory scoring test scenarios & RBAC matrix)
- `tests/README.md`

## Core Principle
Never fabricate or assume passing results. Record exact commands run, pass/fail output, commit/file references, and remaining gaps. Do not mark features **Complete** from Stitch mockups or unverified code.

## Test Pyramid for PCL
1. **Unit Tests:** Cricket scoring rules, extras, strike rotation, NRR/stats, permission evaluators, Dart mappers/formatters (EN/BN).
2. **Database Integration Tests:** Migrations on clean PostgreSQL, constraints, composite/tournament ownership, transactional scoring rollbacks, idempotent delivery writes.
3. **API & Security Tests:** DTO validation, auth lifecycle, RBAC & tournament isolation negative tests, public DTO field-leak checks.
4. **WebSocket Tests:** Event emission post-commit, ordering by `sequenceNo`, deduplication by `eventId`, reconnect + snapshot reconciliation.
5. **Flutter Widget & Integration Tests:** Loading/empty/error/retry states, Light/Dark themes, EN/BN overflow checks, core journeys per app (Spectator account-free, Tournament Admin scoring flow, Super Admin assignment flow).
6. **Build Verification:** `flutter build apk --debug` (and release checks later), `tsc --noEmit`, lint/format gates, `scripts/verify-agent-setup.mjs`.

## Workflow
1. Map requirements/invariants to explicit test cases (positive, boundary, negative, security).
2. Implement deterministic, isolated tests (canonical JSON scoring fixtures under `tests/` when scaffolded).
3. Run targeted tests plus relevant suite checks.
4. Report exact command outputs, failures, and untested areas honestly.
5. Update `source_of_truth/DEVELOPMENT_PROGRESS (1).md` only when evidence passes acceptance criteria.
