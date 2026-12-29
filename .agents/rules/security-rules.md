---
description: Non-negotiable security, RBAC, multi-tournament isolation, secrets hygiene, and database safety rules for PCL.
trigger: always_on
---

# PCL Security Rules (Always On)

- **Server-side authorization:** Enforce role, tournament assignment, granular permission, and entity `tournament_id` ownership on the backend for every protected action. Never trust client-supplied `tournamentId`, roles, or hidden UI buttons.
- **Account-free read-only spectator:** Spectator endpoints must stay strictly read-only and never expose private/draft tournament data, admin accounts, emails, tokens, or internal audit details.
- **No secrets in code or VCS:** Never hardcode or commit API keys, DB URLs, JWT secrets, PATs, `.env` files, or Android signing keys (`*.jks`, `*.keystore`, `key.properties`). Use environment variables only.
- **Never echo secrets:** Never print, log, or paste credentials/tokens from config files or `.env` into chat, logs, or PRs.
- **Passwords & sessions:** Never store plaintext passwords; use strong adaptive hashing (e.g., Argon2id) and safe session revocation.
- **Database safety:** Prefer read-only DB credentials for inspection/MCP tools. Never run destructive SQL (`DROP`, `TRUNCATE`, mass `DELETE`, production migrations) without explicit user approval.
- **Audit trail:** Record actor, timestamp, entity, and delta/reason for score corrections, manual score updates, result finalization, and admin permission changes.
- **Untrusted input:** Validate all REST/WebSocket payloads server-side; enforce idempotency on scoring writes; apply rate limiting to auth and sensitive endpoints.
