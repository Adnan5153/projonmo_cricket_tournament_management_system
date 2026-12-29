# `apps/` — Three Separate Flutter Android Applications

> **Status:** Planned (Phases 8–10). Not yet scaffolded — Flutter/Dart and Android SDK are required locally or in CI.

| Directory (Planned) | App Name | Approved Android `applicationId` | Access Model |
|---|---|---|---|
| `apps/super_admin/` | PCL Super Admin | `com.pcl.superadmin` | Authenticated Super Admin (**Phase 8 implemented; analyze/widget tests passing; APK build pending Android licenses**) |
| `apps/tournament_admin/` | PCL Tournament Admin | `com.pcl.tournamentadmin` | Authenticated, tournament- & permission-scoped admin (**Phase 9 implemented; analyze/widget tests passing; live scoring backend wiring & APK build pending**) |
| `apps/spectator/` | PCL Spectator | `com.pcl.spectator` | Public, read-only, account-free (**Phase 10 implemented; analyze/widget tests passing; APK build pending Android licenses**) |

These must remain **three independently installable Android apps** — never one app with a role switcher.
