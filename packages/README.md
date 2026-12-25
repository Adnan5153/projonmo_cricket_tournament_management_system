# `packages/` — Shared Dart Packages

> **Status:** Planned (Phase 8). Not yet scaffolded.

| Package (Planned) | Responsibility |
|---|---|
| `packages/pcl_design_system/` | Modern Sports Hybrid tokens, light/dark themes, typography (`Inter` + `Noto Sans Bengali`), reusable widgets |
| `packages/pcl_localization/` | Centralized English & Bangla ARB/l10n resources |
| `packages/pcl_domain/` | Immutable DTOs/entities and shared contracts (must **not** replace backend scoring authority) |
| `packages/pcl_api_client/` | Typed NestJS REST + WebSocket client with error handling and reconnect snapshot support |

Shared packages must never introduce role-switcher navigation or bundle privileged admin screens inside the Spectator APK.
