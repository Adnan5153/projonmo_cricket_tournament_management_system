---
name: "PCL — Modern Sports Hybrid"
description: "High-contrast sports broadcasting and tournament management design system for Projonmo Cricket League (PCL) supporting Dark/Light modes and English/Bangla typography."
---

# PCL — Projonmo Cricket League Design System

## Overview

PCL combines the live-action clarity of modern sports broadcasting with the structured precision of tournament management software. Designed for Android and iOS across three distinct roles—Spectator, Tournament Admin, and Super Admin—the interface prioritizes instant score legibility, clear match status indicators, and effortless switching between dark stadium-night surfaces and crisp daylight-readable light surfaces.

The visual language is **Modern Sports Hybrid**: clean, high-contrast surfaces, bold tabular numerals for live scores and net run rates, restrained emerald-green primary actions, and high-visibility crimson exclusively for live match indicators and critical alerts. Every layout accommodates both English (`Inter`) and Bangla (`Noto Sans Bengali`) without clipping or crowding.

### Brand Identity & Logo Placement
- **Wordmark & Crest:** The PCL emblem pairs a geometric emerald cricket-stump & shield mark (`#16C784` on `#101B2D` or `#FFFFFF`) with the bold **PCL** monogram and optional **Projonmo Cricket League** subtitle.
- **Top App Bar Placement:** Anchor the compact PCL crest + wordmark on the leading left (`16px` margin) in Spectator Home and Super Admin Overview; use tournament-specific crests on Tournament Admin screens with a subtle `PCL` platform badge.
- **Clear Space & Minimum Size:** Maintain at least `8px` clear space around the crest; minimum emblem size is `24×24px` in headers and `40×40px` in splash/auth/empty states.

## Colors

The palette anchors on **Primary Green** (`#16C784`) and **Primary Dark Green** (`#0D9F65`) for primary actions, pitch/active states, and winning highlights, balanced against **Deep Navy** (`#101B2D`) and slate-navy surfaces. **Live / Error** (`#F04452`) is reserved strictly for live broadcast badges, wicket events, and destructive confirmations, while **Warning** (`#F5A623`) marks caution states, extras, and pending reviews.

- **Brand & Status Tokens:** `primary-green`, `primary-dark-green`, `deep-navy`, `success`, `warning`, `error`, `live`, and `secondary-text` remain constant across modes.
- **Light Mode:** Built on `light-background` (`#F5F7FA`) and pure white `light-surface` (`#FFFFFF`) with `light-on-surface` (`#172033`) for crisp outdoor readability.
- **Dark Mode:** Built on `dark-background` (`#0B1220`) and `dark-surface` (`#151F30`) with `dark-on-surface` (`#F5F7FA`) for comfortable evening match viewing.

```yaml
colors:
  primary-green: "#16C784"
  primary-dark-green: "#0D9F65"
  deep-navy: "#101B2D"
  secondary-text: "#8491A5"
  success: "#16C784"
  warning: "#F5A623"
  error: "#F04452"
  live: "#F04452"
  primary-10: "#002112"
  primary-30: "#005233"
  primary-40: "#006C45"
  primary-95: "#BFFFD8"
  secondary-20: "#263144"
  secondary-30: "#3C475B"
  secondary-40: "#545F74"
  secondary-70: "#A1ABC3"
  secondary-90: "#D8E3FC"
  secondary-95: "#ECF0FF"
  error-10: "#410008"
  error-30: "#92001F"
  error-90: "#FFDAD9"
  error-95: "#FFEDEC"
  warning-10: "#291800"
  warning-90: "#FFDDB4"
  light:
    background: "#F5F7FA"
    on-background: "#172033"
    surface: "#FFFFFF"
    on-surface: "#172033"
    surface-container: "#ECF0FF"
    surface-container-low: "#F5F7FA"
    surface-container-high: "#D8E3FC"
    on-surface-variant: "#545F74"
    primary: "#16C784"
    on-primary: "#0B1220"
    primary-container: "#BFFFD8"
    on-primary-container: "#002112"
    secondary: "#101B2D"
    on-secondary: "#FFFFFF"
    secondary-container: "#D8E3FC"
    on-secondary-container: "#101B2D"
    error-container: "#FFDAD9"
    on-error-container: "#410008"
    warning-container: "#FFDDB4"
    on-warning-container: "#291800"
    outline: "#8491A5"
    outline-variant: "#D8E3FC"
  dark:
    background: "#0B1220"
    on-background: "#F5F7FA"
    surface: "#151F30"
    on-surface: "#F5F7FA"
    surface-container: "#101B2D"
    surface-container-low: "#0B1220"
    surface-container-high: "#263144"
    on-surface-variant: "#A1ABC3"
    primary: "#16C784"
    on-primary: "#0B1220"
    primary-container: "#005233"
    on-primary-container: "#BFFFD8"
    secondary: "#263144"
    on-secondary: "#F5F7FA"
    secondary-container: "#3C475B"
    on-secondary-container: "#F5F7FA"
    error-container: "#92001F"
    on-error-container: "#FFEDEC"
    warning-container: "#291800"
    on-warning-container: "#FFDDB4"
    outline: "#8491A5"
    outline-variant: "#263144"
```

## Typography

PCL pairs **Inter** for English UI, navigation, and tabular cricket statistics with **Noto Sans Bengali** for Bangla copy, player names, and voice-to-text commentary. Numerical scores, overs, strike rates, and net run rates use `fontFeature: '"tnum" 1'` so columns and live scoreboards never jitter as numbers update. Line heights are tuned slightly generously (`1.45–1.55` for body) to accommodate Bengali vowel signs and conjuncts without vertical clipping.

```yaml
typography:
  score-hero:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 40px
    letterSpacing: -0.75px
    fontFeature: '"tnum" 1'
  score-hero-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: -0.5px
    fontFeature: '"tnum" 1'
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  bn-title:
    fontFamily: "Noto Sans Bengali"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  bn-body:
    fontFamily: "Noto Sans Bengali"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  stat-tabular:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
    fontFeature: '"tnum" 1'
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
```

## Layout & Spacing

Mobile-first **Fluid Grid** built for 390px viewports (Android & iOS) with 16px horizontal page margins and a strict 4px/8px spacing rhythm. Touch targets for scoring buttons, bottom navigation items, and match cards are at least `44px–48px` tall. Data tables (points tables, batting/bowling scorecards) use compact horizontal padding (`8px–12px`) with tabular numerals to fit cleanly on mobile without horizontal cramping.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy is conveyed through **3 tonal surface tiers**, **crisp 1px borders** (`outline-variant`), and **subtle ambient shadows** only on floating surfaces (never heavy drop shadows or unnecessary glassmorphism):

- **Level 0 (Base Canvas):** `light-background` (`#F5F7FA`) / `dark-background` (`#0B1220`) — flat page ground.
- **Level 1 (Cards & Tables):** `light-surface` (`#FFFFFF`) / `dark-surface` (`#151F30`) with 1px `outline-variant` border (`#D8E3FC` light / `#263144` dark) and `0 1px 2px rgba(16, 27, 45, 0.05)` in light mode.
- **Level 2 (Sticky Bars & Bottom Nav):** `light-surface` / `dark-surface-container` (`#101B2D`) with `0 -2px 8px rgba(11, 18, 32, 0.06)` (light) or top hairline border (dark).
- **Level 3 (Dialogs, Bottom Sheets & Dropdowns):** `light-surface` / `dark-surface` with `0 12px 32px rgba(11, 18, 32, 0.18)` (light) or `0 16px 40px rgba(0, 0, 0, 0.45)` (dark) over a `50%` `#0B1220` scrim.

## Shapes

Modern, athletic geometry: medium-rounded cards (`12px–16px`) for match centers and scorecards, crisp `8px–12px` radii for interactive scoring pads and inputs, and pill (`9999px`) badges for live status, over-ball chips, and filter tabs.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and immediate, matching live sports scoring speed. Scoring button taps and tab switches complete in `100ms`; bottom sheets, drawers, and match-event modals enter in `220ms` with smooth deceleration and exit in `150ms`. Only `transform` and `opacity` are animated, and `prefers-reduced-motion` is respected. Live indicators use a subtle, restrained pulse on the status dot only.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Authoritative, concise, and sports-authentic—never chatty or decorative.
- **Capitalisation:** Sentence case for headings, buttons, and empty states; uppercase (`LIVE`, `IND`, `BAN`, `NRR`, `OV`) strictly for team abbreviations, match status tags, and cricket stat headers.
- **Terminology:** Consistent cricket nomenclature across all roles (`Overs`, `Wickets`, `NRR`, `Extras`, `Playing XI`, `Toss`, `Super Over`).
- **Actions:** Verb-first labels (`Start Broadcast`, `End Over`, `Publish Result`, `Correct Delivery`, `Confirm Wicket`).
- **Empty & Error States:** State what is missing and offer a clear next action (e.g., *"No live matches right now. Browse upcoming fixtures."*).
- **Formatting:** Scores always as `Runs/Wickets` (e.g., `164/4`), overs as `O.B` (e.g., `17.4 ov`), and NRR with explicit sign (`+1.425`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-boundary-six`, `badge-wicket`, `badge-extra`, `badge-status-live`, `badge-status-upcoming`, `badge-status-completed`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-primary-disabled`, `button-secondary`, `button-tertiary`, `button-destructive`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Skeleton** → `@components/skeleton.html` — `skeleton-text`, `skeleton-card`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
