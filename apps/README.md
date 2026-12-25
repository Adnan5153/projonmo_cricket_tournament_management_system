# `apps/` — Three Separate Flutter Android Applications

> **Status:** Planned (Phases 8–10). Not yet scaffolded — Flutter/Dart and Android SDK are required locally or in CI.

| Directory (Planned) | App Name | Proposed Android `applicationId` (TBD) | Access Model |
|---|---|---|---|
| `apps/super_admin/` | PCL Super Admin | `com.pcl.superadmin` | Authenticated Super Admin |
| `apps/tournament_admin/` | PCL Tournament Admin | `com.pcl.tournamentadmin` | Authenticated, tournament- & permission-scoped admin |
| `apps/spectator/` | PCL Spectator | `com.pcl.spectator` | Public, read-only, account-free |

These must remain **three independently installable Android apps** — never one app with a role switcher.
