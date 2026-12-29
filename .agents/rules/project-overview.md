---
description: Projonmo Cricket League (PCL) product summary, roles, localization, and source-of-truth navigation. Load when orienting on PCL requirements or product scope.
trigger: model_decision
---

# PCL Project Overview

- **Product:** Projonmo Cricket League (PCL) — a reusable, multi-tournament cricket management and live spectator platform.
- **Deliverables:** Three separate, independently installable Flutter Android apps sharing one NestJS backend, one PostgreSQL database, and WebSocket real-time updates:
  1. `PCL Super Admin` — platform-wide tournaments, admins, permissions, and oversight.
  2. `PCL Tournament Admin` — assigned tournament management, fixtures, toss, live scoring, commentary, broadcasts, and results.
  3. `PCL Spectator` — public, read-only, account-free browsing, live scores, commentary, scorecards, stats, broadcasts, and replays.
- **Format & Localization:** Initial tournament format is `Group Stage -> Knockout Stage -> Final` with manual group assignment and manual qualification. All apps support English + Bangla (`Inter` + `Noto Sans Bengali`) and Light + Dark themes.
- **Canonical Docs (read before major decisions):**
  - `source_of_truth/SOURCE_OF_TRUTH (1).md`
  - `source_of_truth/TECHNICAL_ARCHITECTURE (1).md`
  - `source_of_truth/DEVELOPMENT_PROGRESS (1).md`
  - `docs/DOMAIN_RULES.md`
  - `docs/ADR_PHASE_1.md` (proposed decisions awaiting approval)
  - `reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/pcl_design_system.md`
- **Out of Scope Unless Approved:** Mandatory spectator login, ticketing/payments, betting, player transfer marketplace, social/DM features, separate web admin dashboard, automatic qualification replacing manual qualification, iOS delivery.
