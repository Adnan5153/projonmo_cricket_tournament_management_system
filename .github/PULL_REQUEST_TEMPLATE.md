## Summary
<!-- Briefly describe what this PR changes and which Phase/Milestone it addresses. -->

## Affected PCL Boundaries
- [ ] `apps/super_admin` (PCL Super Admin Android)
- [ ] `apps/tournament_admin` (PCL Tournament Admin Android)
- [ ] `apps/spectator` (PCL Spectator Android — account-free, read-only)
- [ ] `packages/*` (shared Dart package — no role-switcher coupling)
- [ ] `backend/api` (NestJS API / scoring engine / WebSockets)
- [ ] `database/` (PostgreSQL schema / migrations)
- [ ] `docs/` or `source_of_truth/`

## Architecture & Security Checklist
- [ ] Flutter code does NOT connect directly to PostgreSQL or hold admin secrets.
- [ ] Privileged endpoints enforce role + assigned tournament + granular permission on the server.
- [ ] Cross-tournament entity ownership validated (`tournament_id` consistency).
- [ ] Cricket scoring logic runs authoritatively on the backend inside DB transactions.
- [ ] No hardcoded credentials, API keys, `.env`, or Android signing keys committed.
- [ ] EN + BN localization and Light + Dark theme checked (for UI changes).

## Verification Evidence
<!-- Paste exact commands run and actual results. Do not claim untested features are complete. -->
- Tests run:
- Result:
- `source_of_truth/DEVELOPMENT_PROGRESS (1).md` updated? (Yes / No / N/A)
