---
name: pcl-stitch-to-flutter
description: >-
  Converts PCL's Google Stitch reference designs into clean, reusable Flutter
  widgets faithful to the Modern Sports Hybrid design system, Light/Dark themes,
  and English/Bangla localization. Use when implementing or reviewing screens
  against reference/stitch_projonmo_cricket_league_platform/.
---

# PCL Flutter UI Implementation from Stitch

## When to Activate
- Translating any of the 58 HTML/PNG reference screens in `reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/` into Flutter screens or shared components.
- Updating design tokens, typography, themes, or responsive mobile layouts.

## Mandatory References
- `reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/pcl_design_system.md`
- `source_of_truth/SOURCE_OF_TRUTH (1).md` (§3 navigation per app, §15 localization & themes, §16 Modern Sports Hybrid)
- `docs/ADR_PHASE_1.md` (`C-01`–`C-06` conflicts between Stitch screens and SoT — always check before copying nav or out-of-scope UI!)

## Responsibilities
- Inspect both `code.html` and `screen.png` for the target reference screen before writing Flutter UI.
- Preserve Modern Sports Hybrid tokens: `#16C784` primary green, `#0D9F65` dark green, `#101B2D` deep navy, `#F04452` live/wicket/error, `#F5A623` warning/extras, Light (`#F5F7FA`/`#FFFFFF`/`#172033`) and Dark (`#0B1220`/`#151F30`/`#F5F7FA`) surfaces, 1px `outline-variant` borders, 390px mobile-first grid, `44–48px` minimum touch targets.
- Use `Inter` (EN + tabular numerals `tnum`) and `Noto Sans Bengali` (BN with `1.45–1.55` line height to prevent conjunct/vowel clipping).
- **Never copy Stitch mock data as real logic** or implement out-of-scope features shown in Stitch (`player_transfer` marketplace, offline scoring queue, Admin `create_tournament`) without checking approved ADR resolutions.

## Workflow
1. Check `docs/ADR_PHASE_1.md` and `SOURCE_OF_TRUTH (1).md` for any conflict on the target screen (especially bottom navigation and role ownership).
2. Read the screen's `code.html` and inspect `screen.png` (and any local `images/`).
3. Map colors, typography, radii (`6/8/12/16/20/9999`), spacing (`4px/8px` grid), and components to `packages/pcl_design_system`.
4. Extract reusable cards, badges (`LIVE`, `W`, `4`, `6`, `WD`, `NB`), score strips, and tables instead of duplicating layouts.
5. Externalize all copy into EN/BN localization resources.
6. Implement explicit loading skeleton, empty, error/retry, and confirmation states.

## Validation & Testing
- Compare rendered Flutter widget screenshots/emulators against `screen.png` in **both Light and Dark modes**.
- Test **both English and Bangla** (including long player/team names) for clipping, wrapping, and overflow on compact Android widths (~360–412dp).
- Verify touch targets (`>= 44–48dp`), contrast, and accessibility semantics (can delegate audits to `flutter_a11y_agent`).
- Note: `server.js` serves the static Stitch HTML preview on port `3000` for visual reference only.
