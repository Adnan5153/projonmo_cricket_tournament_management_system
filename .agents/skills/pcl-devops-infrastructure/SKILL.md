---
name: pcl-devops-infrastructure
description: >-
  Guides environment configuration, local/CI automation, Docker (when approved),
  PostgreSQL deployment, backups/recovery, NestJS deployment, Android build and
  signing pipelines, logging, and monitoring for PCL. Use for infra, CI/CD,
  env, release, or observability tasks.
---

# PCL DevOps & Infrastructure

## When to Activate
- Setting up environment templates, CI/CD workflows (`.github/workflows/`), Docker configs, PostgreSQL hosting/backups, backend deployment, Android signing/release pipelines, health probes, or structured logging/monitoring.

## Mandatory References
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§17 observability, §19 deployment & environments, §20 open decisions)
- `docs/ADR_PHASE_1.md` (hosting, managed PostgreSQL, storage, streaming, monitoring, and CI remain TBD until approved)
- `.env.example`, `.gitignore`, `scripts/`

## Responsibilities
- Maintain strict environment separation (`development`, `staging`, `production`) with secret injection via env vars / secret managers (never committed files).
- Keep infrastructure provider choices explicitly marked **TBD** until approved; avoid locking vendor-specific code inside core domain modules.
- Design reliable PostgreSQL backup, point-in-time recovery, and tested restore procedures before production launches.
- Plan separate CI workflows:
  1. Repo hygiene (`verify-agent-setup.mjs`, syntax/env checks)
  2. Backend CI (lint, `tsc --noEmit`, unit tests, Postgres integration tests)
  3. Flutter CI (`dart format`, `flutter analyze`, `flutter test`, per-app Android APK builds)
- Plan `/health` and `/ready` probes, structured JSON logging (without leaking PII/tokens), error tracking, and alerting.

## Workflow
1. Confirm target environment and whether provider/Docker choices are approved before provisioning or adding IaC.
2. Keep `.env.example` placeholder-only (document variable names, purpose, and phase).
3. Ensure Android release keystores (`*.jks`, `*.keystore`, `key.properties`) stay outside Git and use CI secret injection.
4. Test migration, startup, rollback, and backup/restore steps on non-production environments first.
5. Verify scripts on the actual OS (watch Windows PowerShell/CMD `.bat`/`.ps1` differences vs Linux CI runners).

## Security Guardrails
- Never expose database ports publicly without network controls/TLS.
- Never commit secrets, tokens, service-account keys, or signing keystores.
- Require explicit approval for production deployments, destructive migrations, or Docker socket MCP access.
