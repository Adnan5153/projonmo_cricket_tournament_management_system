---
description: Testing, QA, verification gates, and evidence requirements for PCL features. Load when writing tests, verifying fixes, or updating development progress.
trigger: model_decision
---

# PCL Testing & Verification Rules

- **Evidence over claims:** Never claim a feature is implemented, built, passing, or Complete unless the corresponding command/test actually ran and passed in the current state.
- **Update progress truthfully:** Update `source_of_truth/DEVELOPMENT_PROGRESS (1).md` only with exact file paths, test commands run, results, and known limitations.
- **Minimum verification gates (once scaffolded):**
  - Repository hygiene: `node scripts/verify-agent-setup.mjs` and `npm run lint` / `check:env` (note Windows shim issue in existing `check-env.mjs` until fixed).
  - Backend (NestJS): lint, `tsc --noEmit`, unit tests, PostgreSQL integration tests, API/RBAC security tests.
  - Cricket scoring engine: exhaustive edge-case coverage per `docs/DOMAIN_RULES.md` (dot/runs/4/6, strike rotation, wide, no-ball + free hit, bye/leg-bye, penalty, all dismissals, FOW, bowler max overs, all-out, mid-over chase win, tie + Super Over, mid-innings delivery correction recalculation, idempotent duplicate delivery).
  - Flutter (per app & shared package): `dart format --output=none --set-exit-if-changed`, `flutter analyze`, `flutter test`, Android debug APK build.
  - Real-time (WebSockets): event ordering, deduplication by `eventId`, gap detection via `sequenceNo`, reconnect + REST snapshot sync.
  - Security: cross-tournament access denial, unassigned admin denial, spectator write denial, privilege escalation denial, leaked-field checks.
  - UI: EN + BN localization overflow/clipping check, Light + Dark mode contrast check, Stitch design parity.
