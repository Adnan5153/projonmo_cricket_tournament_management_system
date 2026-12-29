---
name: pcl-flutter-engineering
description: >-
  Guides Flutter and Dart engineering for PCL's three separate Android apps
  (Super Admin, Tournament Admin, Spectator) and shared Dart packages. Use when
  scaffolding, building, refactoring, debugging, localizing, theming, or testing
  Flutter UI, state, navigation, or Android builds.
---

# PCL Flutter Engineering

## When to Activate
- Creating or modifying any of the three apps (`apps/super_admin`, `apps/tournament_admin`, `apps/spectator`) or shared packages (`packages/*`).
- Implementing widgets, state management, routing, API clients, EN/BN localization, Light/Dark themes, or Android builds.

## Mandatory References
- `source_of_truth/SOURCE_OF_TRUTH (1).md` (§3 separate apps & navigation, §15 localization/themes, §21 Android requirements)
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§5.1 Flutter client layer, §15 localization/theming)
- `docs/ADR_PHASE_1.md` (state management & Android `applicationId`s remain TBD until approved)
- `reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/pcl_design_system.md`

## Responsibilities
- Maintain strict separation across the three independently installable Android APKs (separate entry points and `applicationId`s; never merge with a role switcher).
- Share reusable UI, tokens, l10n, immutable models, and typed API client via `packages/*` without leaking admin screens into the Spectator bundle.
- Keep business/scoring authority on the NestJS backend; clients validate forms for UX and render backend-confirmed snapshots.
- Centralize EN + BN strings and semantic Light/Dark theme tokens; handle loading, empty, error, and retry states on every view.

## Workflow
1. Confirm target app or shared package and verify navigation matches approved SoT (note open conflicts `C-01`, `C-02` in `docs/ADR_PHASE_1.md`).
2. Confirm whether state management/routing packages are approved before adding new dependencies.
3. Build small, composable widgets separated from controllers/notifiers and repository/API layers.
4. Wire EN/BN localization keys (`Inter` + `Noto Sans Bengali`, tabular numerals `tnum` for stats/scores) and verify both Light and Dark themes.
5. Handle device permissions cleanly (camera/mic only in authorized Admin broadcast/voice-commentary flows).
6. Add unit tests for logic/mappers and widget tests for key states and overflows.

## Coding Standards
- Zero errors/warnings from `flutter analyze`; format with `dart format`.
- No hardcoded UI strings, colors, API URLs, or credentials.
- No direct PostgreSQL connections or admin secrets in Dart code.
- Use `const` constructors where possible and avoid heavy work in `build()`.

## Validation & Testing
- `dart format --output=none --set-exit-if-changed .`
- `flutter analyze`
- `flutter test`
- Android build check (`flutter build apk --debug`) once Android licenses are accepted and app scaffold exists.
