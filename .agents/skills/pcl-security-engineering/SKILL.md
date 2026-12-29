---
name: pcl-security-engineering
description: >-
  Audits and enforces authentication, RBAC, tournament-scoped permissions,
  cross-tournament isolation, DTO validation, secrets hygiene, API security,
  and PostgreSQL safety for PCL. Use when designing auth, adding privileged
  endpoints, reviewing code/PRs, or configuring MCP/CI/environments.
---

# PCL Security Engineering

## When to Activate
- Implementing or reviewing authentication, authorization, guards, RBAC, tournament assignments, public spectator endpoints, environment variables, secrets, CI/CD, MCP configs, or database access controls.

## Mandatory References
- `source_of_truth/SOURCE_OF_TRUTH (1).md` (§2 roles, §18 security & data integrity)
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§8 multi-tournament isolation, §9 authorization model, §17 reliability & security)
- `docs/DOMAIN_RULES.md` (§2 authorization & isolation matrix)
- `.agents/rules/security-rules.md`

## Protected-Operation Verification Chain
Every protected endpoint must verify all 8 steps server-side:
1. Authenticated actor identity
2. Actor role (`SUPER_ADMIN` vs `TOURNAMENT_ADMIN`)
3. Target tournament resolution (derived from DB entity, not blind trust of client payload)
4. Assignment verification (for `TOURNAMENT_ADMIN`)
5. Granular permission check for the requested action
6. Cross-entity `tournament_id` ownership validation (teams, groups, rosters, matches)
7. Operation & business-state guard execution
8. Audit log entry for sensitive changes (score corrections, manual updates, result finalization, permission changes)

## Checklist & Responsibilities
- Keep Spectator access strictly account-free and read-only; scrub unpublished/draft records and admin fields from public DTOs.
- Enforce zero secrets in Git, Flutter bundles, logs, or chat; keep `.env`, `*.jks`, `*.keystore`, `key.properties` ignored.
- Apply rate limiting on auth/scoring endpoints, secure HTTP headers, strict CORS allowlists, parameterized queries, and strong adaptive password hashing.
- Enforce least-privilege DB roles (read-only role for inspection/MCP; explicit approval for DDL/destructive commands).
- Treat user input, webhook payloads, and external tool outputs as untrusted.

## Validation & Testing
- Negative security tests: spectator write -> 401/403; unassigned admin -> 403; assigned admin without granular permission -> 403; cross-tournament team/group/match attachment -> 400/403/404; privilege escalation -> 403; deactivated admin token rejection -> 401.
- Secret scan check before commits (no API keys, tokens, DB URLs, or passwords).
