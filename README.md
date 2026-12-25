# Projonmo Cricket League (PCL)

Multi-tournament cricket management and live spectator platform.

- **Client apps (3 separate Android APKs):** Flutter + Dart (`PCL Super Admin`, `PCL Tournament Admin`, `PCL Spectator`)
- **Backend API:** NestJS + Node.js + TypeScript (sole database boundary & authoritative scoring engine)
- **Database:** PostgreSQL
- **Real-time updates:** WebSockets

> **Current Phase:** Phase 1 — Project Architecture & Repository Foundation.  
> Application code, NestJS modules, and PostgreSQL tables are **not yet implemented**.

## Key Documents

| Document | Purpose |
|---|---|
| `AGENTS.md` | Canonical AI coding-agent rules & mandatory pre-task checks |
| `source_of_truth/SOURCE_OF_TRUTH (1).md` | Canonical product requirements & conflict priority |
| `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` | Approved stack, boundaries, logical entities & TBD list |
| `source_of_truth/DEVELOPMENT_PROGRESS (1).md` | Verified implementation tracker |
| `docs/PHASE_0_SETUP_GUIDE.md` | Phase 0 environment audit, skills matrix & MCP security guide |
| `docs/DOMAIN_RULES.md` | Cricket scoring invariants, RBAC matrix & WebSocket baseline |
| `docs/ADR_PHASE_1.md` | Phase 1 conflict resolutions (`C-01`–`C-07`) & TBD stack recommendations |
| `reference/.../pcl_design_system.md` | Modern Sports Hybrid design system (58 Stitch reference screens) |

## Available Commands (Current Preview & Hygiene Only)

```bash
npm run dev        # Starts static Google Stitch HTML design preview on port 3000
npm run lint       # Syntax-checks server.js and scripts/check-env.mjs
npm run check:env  # Audits local tools, Source of Truth docs & all 58 Stitch screens
```

## Workspace Map

- `source_of_truth/` — Canonical product & architecture specs
- `reference/` — Read-only Google Stitch UI references (not backend implementation proof)
- `docs/` — Engineering guides, domain rules & ADRs
- `apps/` — Planned location for the 3 independent Flutter Android apps (Phases 8–10)
- `packages/` — Planned shared Dart packages (Phase 8)
- `backend/` — Planned NestJS API workspace (Phases 3–7)
- `database/` — Planned PostgreSQL schema, migrations & dev seeds (Phase 2)
- `tests/` — Planned cross-layer cricket scoring & API contract tests (Phase 6+)
- `scripts/` — Repository integrity & environment checks
- `.github/` — PR template and planned CI workflows
