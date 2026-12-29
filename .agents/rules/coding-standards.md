---
description: PCL coding standards for Dart/Flutter, TypeScript/NestJS, SQL/PostgreSQL, localization, and theming. Load when writing or reviewing code.
trigger: model_decision
---

# PCL Coding Standards

## General
- Keep changes minimal, incremental, and aligned with existing repo conventions.
- Do not introduce unused dependencies, speculative abstractions, or dead placeholder code.
- Separate product requirements (`source_of_truth/`), ADRs (`docs/`), and implementation code.
- Use stable IDs (UUID/BIGINT) as identifiers — never rely on display names as unique keys.
- Use explicit error handling; never silently swallow exceptions or display false success states.

## Flutter & Dart
- Follow Effective Dart and `flutter analyze` with zero errors/warnings.
- Format code with `dart format`.
- Compose small, reusable widgets; keep business logic and API calls out of `build()` methods.
- Centralize all user-facing strings in EN + BN localization resources (no hardcoded UI copy).
- Use semantic theme tokens from `pcl_design_system.md` (Light & Dark modes; `Inter` + `Noto Sans Bengali`; tabular numerals `tnum` for scores/overs/NRR).
- Handle loading, empty, error, and retry states explicitly on every screen.

## NestJS & TypeScript
- Organize by domain module (`auth`, `tournaments`, `teams`, `players`, `groups`, `fixtures`, `scoring`, `commentary`, `scorecards`, `results`, `statistics`, `broadcasts`, `notifications`, `audit`, `health`).
- Enable strict TypeScript (`strict: true`); avoid `any`.
- Validate all incoming payloads with DTO validation; return explicitly shaped safe response DTOs.
- Use dependency injection, guards for auth/RBAC, interceptors/filters for structured logging and consistent errors.
- Format with Prettier and lint with ESLint when scaffolded.

## PostgreSQL
- Normalize core entities with explicit foreign keys, `NOT NULL`, `UNIQUE`, and `CHECK` constraints.
- Index foreign keys and common tournament/match query paths.
- Use transactions for multi-row mutations — mandatory for scoring events and delivery corrections.
- Store timestamps in UTC (`TIMESTAMPTZ`).
