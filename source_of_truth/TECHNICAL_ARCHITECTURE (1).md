# PCL --- Technical Architecture

## Architecture Plan, System Boundaries, and Implementation Decisions

**Document type:** Technical architecture reference\
**Product:** PCL (Projonmo Cricket League)\
**Status:** Core technology stack approved; provider-level and implementation-specific decisions remain **TBD**.

------------------------------------------------------------------------

## 1. Purpose

This document describes how PCL should be structured technically. It
complements `SOURCE_OF_TRUTH.md`, which defines what the product is and
what it must do.

Do not invent technology decisions and present them as approved. Where
the current project has already selected a framework, database, backend,
or provider, document the actual choice here. Otherwise, retain the
**TBD** marker until the product owner or engineering team approves a
decision.

## 2. Confirmed application structure

PCL is delivered as three separate Android applications, all built with Flutter:

1. **PCL Super Admin** — platform-wide administration.
2. **PCL Tournament Admin** — management of assigned tournaments.
3. **PCL Spectator** — public, read-only tournament and match experience.

These are separate installable Android apps with separate application entry points and Android application/package identities. They share one backend and a common domain model. They must not be implemented as three role modes inside one installed app.

The approved core stack is Flutter/Dart for the three Android clients, NestJS on Node.js with TypeScript for the shared backend API, PostgreSQL for persistent data, and WebSockets for real-time communication. Specific ORM, WebSocket adapter/library, authentication implementation, streaming provider, and deployment platform remain TBD until selected. These are approved technology choices, not proof that implementation is already complete.

## 3. Architecture principles

1.  Multi-tournament data model from the beginning.
2.  Clear separation between presentation, business logic, and
    persistence.
3.  Server-side authorization for every privileged operation.
4.  One authoritative scoring engine for all score calculations.
5.  Real-time updates for live matches.
6.  Reliable persistence and auditable corrections.
7.  Provider-independent boundaries for streaming, notifications, and
    media.
8.  Localization and theming built into the application foundation.
9.  Testable business rules and predictable error handling.
10. No secrets or privileged credentials in client-side code.

## 4. Current technology inventory

Complete this table based on the imported Google AI Studio project and
actual implementation. Do not guess.

  Layer                          Selected choice                 Status / notes
  ------------------------------ ------------------------------ ------------------------------
  Mobile application framework   Flutter                        Approved; implementation to verify
  Language                       Dart                           Approved; implementation to verify
  UI/component system            TBD                            Inspect project / select as needed
  Backend runtime/framework      NestJS on Node.js              Approved; implementation to verify
  Backend language               TypeScript                     Approved; implementation to verify
  Database                       PostgreSQL                     Approved; implementation to verify
  ORM/data access                Prisma                          Approved (2026-12-26); SQL constraints in migrations; not yet scaffolded
  Authentication implementation  Self-hosted NestJS (Argon2id + JWT + rotating refresh tokens)   Approved (2026-12-26); not yet implemented
  Real-time transport            WebSockets                      Approved; not yet implemented
  WebSocket library/adapter      Socket.IO (`@nestjs/platform-socket.io`)   Approved (2026-12-26); not yet implemented
  Flutter state / routing        Riverpod + `go_router`          Approved (2026-12-26); not yet scaffolded
  File/media storage             TBD                            Select provider
  Live streaming provider        TBD                            Select provider
  Push notification provider     TBD                            Select provider
  Hosting/deployment             TBD                            Select environment/provider
  Analytics/monitoring           TBD                            Select as needed
  Testing framework              TBD                            Confirm during implementation

**Rule:** The core stack above reflects approved product-owner decisions. Mark implementation status only after verifying actual code and configuration; keep provider-level choices TBD until selected.

## 5. High-level system architecture

The logical architecture should contain these layers:

### 5.1 Flutter client applications

Maintain three Flutter app targets, preferably in a monorepo or coordinated workspace:
- `apps/super_admin` — PCL Super Admin Android app.
- `apps/tournament_admin` — PCL Tournament Admin Android app.
- `apps/spectator` — PCL Spectator Android app.

The exact directory layout may differ, but the three app entry points and Android application IDs must remain distinct. Share code through packages/modules such as:
- `packages/design_system` — shared widgets, design tokens, typography, and theme support.
- `packages/localization` — English and Bangla resources.
- `packages/domain` — shared entities and business contracts.
- `packages/api_client` — typed backend API client and error handling.
- `packages/shared` — carefully selected utilities and common infrastructure.

Keep role-specific navigation and feature modules in the relevant app. Do not place privileged admin functionality in the spectator app bundle unless there is a clear, approved reason; the backend must still enforce access regardless of client packaging.

Each app is responsible for its own navigation, presentation, device permissions, and role-specific workflows. Shared packages must not create a single-app role-switcher architecture.



Responsibilities: - Render role-specific interfaces. - Handle
navigation, localization, and themes. - Validate form input for
usability. - Display live match state and statistics. - Request
authorized operations from backend services. - Subscribe to permitted
real-time updates. - Manage device permissions for camera and
microphone. - Display loading, empty, error, and offline states.

The client is not the authority for permissions, final scores, or
trusted statistics.

### 5.2 Backend/API layer

Responsibilities: - Authenticate administrators. - Authorize every
protected operation. - Enforce tournament assignment and permissions. -
Validate tournament, team, player, fixture, and match relationships. -
Run match and scoring business logic. - Persist authoritative records. -
Publish real-time updates. - Trigger notification and media workflows. -
Record important administrative changes.

### 5.3 Data layer

Responsibilities: - Persist application entities and relationships. -
Enforce uniqueness and referential integrity. - Support reliable
transactions for scoring operations. - Store timestamps and audit
information. - Isolate data by tournament. - Support efficient queries
for live matches, fixtures, scorecards, and statistics.

### 5.4 External service integrations

Provider-backed capabilities may include: - Authentication. - Real-time
messaging. - Push notifications. - Image and file storage. - Live video
ingest, transcoding, playback, and recording. - Logging, monitoring, and
crash reporting.

Each integration must have a clear interface so providers can be changed
without rewriting core cricket logic.

## 6. Suggested domain modules

Organize the implementation around business domains, whether the
codebase uses folders, packages, services, or another structure.

  Module              Main responsibility
  ------------------- -------------------------------------------------
  Identity & Access   Admin authentication, roles, permissions
  Tournament          Tournament lifecycle and configuration
  Team                Team records and tournament rosters
  Player              Player profiles and attributes
  Group & Stage       Groups, stages, and manual qualification
  Fixture             Match scheduling and venue details
  Match Setup         Toss, teams, opening batters, opening bowler
  Scoring Engine      Deliveries, innings state, extras, wickets
  Commentary          Text commentary and voice-to-text workflow
  Scorecard           Batting, bowling, innings summaries
  Results             Match finalization and Player of the Match
  Statistics          Derived player, team, and tournament statistics
  Broadcast           Live stream lifecycle and replay references
  Notifications       Event-driven notifications
  Localization        English and Bangla resources
  Media               Images, logos, profile photos, recordings

## 7. Data model --- logical entities

The following is a logical starting point, not a final database schema.
Confirm fields, constraints, and normalization against the chosen
database.

### Platform and access

-   `User`: administrator identity and account status.
-   `Role`: Super Admin or Tournament Admin.
-   `TournamentAdminAssignment`: links an admin to a tournament.
-   `Permission`: an allowed administrative capability.
-   `AdminPermissionAssignment`: permissions granted within an
    assignment.

Spectators do not require a user record to browse public content.

### Tournament structure

-   `Tournament`: identity, branding, dates, status, format, rules.
-   `TournamentStage`: group stage, knockout stage, final, and future
    stage types.
-   `Group`: group identity and tournament relationship.
-   `GroupTeam`: team membership in a group and any required
    ordering/standing data.
-   `QualificationSelection`: administrator-selected teams advancing to
    a stage.

### Teams and players

-   `Team`: tournament-specific team record.
-   `Player`: player profile and cricket attributes.
-   `TeamPlayer`: roster membership, jersey number, and roster status.

If player identity must be shared across tournaments in the future,
separate a reusable person/player identity from tournament-specific
registration. Do not assume this behavior without approval.

### Matches and scoring

-   `Match`: tournament, stage, teams, schedule, venue, status,
    configuration, result reference.
-   `Toss`: toss winner and decision.
-   `Innings`: batting team, bowling team, innings order, totals, and
    state.
-   `Delivery`: ordered ball event and its scoring inputs.
-   `Wicket`: dismissal details linked to the relevant delivery.
-   `Extra`: extra type and runs, if represented separately.
-   `Commentary`: text, language, delivery/match reference, author,
    publication state.
-   `ScoreCorrection/AuditEvent`: record of important changes and actor.
-   `MatchResult`: finalized outcome and Player of the Match.
-   `PlayerMatchPerformance`: match-derived batting and bowling figures.

Choose either normalized event records or a carefully defined event
payload, but keep a single authoritative representation of each
delivery. Avoid storing conflicting copies of the same score as
independent truths.

### Media and notifications

-   `Broadcast`: match, provider identifiers, status, start/end
    timestamps.
-   `Replay`: recording/provider reference and availability.
-   `NotificationEvent`: source event and delivery status.
-   `DeviceSubscription`: optional device-level notification
    subscription that does not require spectator account registration.

## 8. Multi-tournament isolation

Every tournament-owned record must be traceable to its tournament,
directly or through a validated parent relationship.

Backend rules must ensure: - Tournament Admins can only access assigned
tournaments. - A team cannot be attached to the wrong tournament by an
unauthorized operation. - A match's teams belong to the match's
tournament. - Group membership references valid teams in the same
tournament. - Player roster selections are valid for the participating
team. - Public queries return only published/public tournament
information. - Cross-tournament queries are available only to authorized
Super Admin operations.

Do not rely on client-supplied tournament IDs as proof of authorization.

## 9. Authorization model

Use server-side role and permission checks.

### Super Admin

Platform-wide administrative access.

### Tournament Admin

Access is scoped to each assigned tournament and to the permission set
granted for that assignment.

### Spectator

Read-only access to public tournament and match data. No account is
required.

For every protected API/action: 1. Identify the authenticated actor. 2.
Determine the actor's role. 3. Resolve the relevant tournament. 4.
Verify assignment and permission. 5. Validate the operation and entity
relationships. 6. Execute the operation. 7. Record an audit event for
important changes. 8. Return a safe result without exposing secrets.

## 10. Scoring engine architecture

The scoring engine must be the single source of truth for match
calculations.

### 10.1 Delivery event

Each delivery should be stored as an ordered, uniquely identified event
with enough information to calculate: - Batter and bowler. - Runs off
the bat. - Extra type and extra runs. - Whether the delivery counts as a
legal ball. - Wicket and dismissal details. - Commentary reference, if
any. - Event sequence and timestamps. - Actor and correction metadata
where appropriate.

The exact event schema must be aligned with the cricket rules supported
by PCL.

### 10.2 Derived match state

The engine calculates: - Innings total. - Wickets. - Legal balls and
overs. - Extras breakdown. - Batter figures. - Bowler figures. - Current
batting pair. - Current bowler. - Fall of wickets. - Run rate and
required run rate where applicable. - Innings completion and match
progression.

### 10.3 Corrections

A correction must update the authoritative event history and trigger
deterministic recalculation of all dependent state. Avoid updating only
the visible total while leaving scorecards or statistics stale.

Use transactions or an equivalent consistency mechanism so a delivery
cannot be partially saved.

### 10.4 Manual score updates

Define how manual adjustments relate to delivery history. They must be
clearly identified, authorized, auditable, and reflected consistently.
Do not silently fabricate ball events to make a manual total appear
ball-by-ball complete.

### 10.5 Cricket rules

The scoring engine must use the match's configured rules. Detailed edge
cases---such as dismissal eligibility on each extra, strike changes,
over completion, retired hurt, penalties, interruptions, and target
calculations---must be specified and tested before claiming
comprehensive cricket-rule coverage.

## 11. Real-time updates

Live match changes should be delivered to authorized clients and
spectators with low latency.

Suggested event categories: - Match status changed. - Delivery recorded
or corrected. - Innings state changed. - Wicket recorded. - Commentary
published. - Match result finalized. - Broadcast status changed.

Requirements: - Use stable event IDs and match IDs. - Preserve event
ordering or provide a way to reconcile ordering. - Handle reconnects and
missed updates. - Fetch a fresh authoritative match snapshot after
reconnect when necessary. - Prevent duplicate application of the same
event. - Do not trust client-side event payloads as authoritative
scoring state.

The approved real-time transport is **WebSockets**. The specific NestJS WebSocket adapter/library and deployment topology remain TBD until selected. Use stable event IDs, ordering/reconciliation, reconnect handling, and authoritative snapshots as described above.

## 12. Live broadcast architecture

The mobile client should not be treated as a complete streaming server.

A production broadcast flow generally requires: 1. Admin requests
permission to use camera and microphone. 2. Client obtains a
stream/session from the approved media service. 3. Client publishes the
stream to the service. 4. Service handles ingest and playback
distribution. 5. Spectator clients receive an authorized playback
reference. 6. Recording is stored by the media provider or media
pipeline. 7. PCL stores provider references and replay metadata. 8.
Broadcast/replay status is associated with the correct match.

Select a provider and document supported protocols, costs, recording
retention, playback access, regional availability, and failure handling
before implementation.

## 13. Voice commentary architecture

Voice commentary flow: 1. Admin activates voice input. 2. Client
requests microphone permission. 3. Speech recognition converts Bangla or
English speech to text. 4. Admin reviews and edits the text. 5. Admin
submits the commentary. 6. Backend validates authorization and match
state. 7. Commentary is saved and published.

Speech recognition provider and on-device/cloud behavior are **TBD**. Do
not publish recognized text without administrator confirmation.

## 14. Notifications architecture

Generate notifications from trusted backend events, not solely from
client-side screen state.

Examples: - Scheduled match reminder. - Match started. - Wicket
recorded. - Match completed. - Tournament announcement published.

Define deduplication keys, delivery status, retry policy, user/device
subscription behavior, and quiet/preference rules when the notification
implementation is selected.

Spectator notification subscriptions must not force account
registration.

## 15. Localization and theming

-   Keep English and Bangla strings in centralized localization
    resources.
-   Avoid hardcoded user-facing strings in UI components.
-   Support Bangla text shaping and suitable fonts.
-   Keep date, time, number, and cricket terminology formatting
    consistent.
-   Use semantic theme tokens rather than hardcoded colors.
-   Verify contrast and component states in both light and dark themes.

## 16. API and service boundaries

Define APIs around business operations rather than exposing unrestricted
database writes.

Potential operation groups: - Authentication and administrator
profile. - Tournament CRUD and publication. - Admin assignment and
permission management. - Team and player management. - Group and
qualification management. - Fixture and match setup. - Scoring event
submission and correction. - Commentary submission. - Match
finalization. - Statistics queries. - Broadcast lifecycle and replay
metadata. - Notification event creation and subscription.

Exact routes, request schemas, response schemas, and versioning are
**TBD** until the backend is inspected or selected.

## 17. Reliability, security, and observability

Minimum engineering expectations: - Validate input on the server. -
Enforce authorization on every protected operation. - Store passwords
only using a secure password hashing/authentication system. - Keep API
keys and secrets out of client bundles and source control. - Use secure
transport. - Apply rate limits to sensitive endpoints. - Log important
administrative and scoring changes. - Monitor errors, latency, and
service availability. - Back up persistent data and define restoration
procedures. - Handle service failures without falsely showing successful
scoring or broadcast actions. - Avoid exposing private admin data in
public responses.

## 18. Testing strategy

### Unit tests

-   Delivery calculations.
-   Extras and legal-ball logic.
-   Wicket calculations.
-   Over progression.
-   Innings completion.
-   Player and team statistics.
-   Permission evaluation.
-   Localization formatting.

### Integration tests

-   Tournament creation and assignment.
-   Team and player management.
-   Fixture creation and match setup.
-   Delivery submission and correction.
-   Match finalization.
-   Real-time event delivery.
-   Broadcast metadata and replay association.
-   Notification event generation.

### End-to-end tests

-   Spectator follows a live match without login.
-   Tournament Admin manages only assigned tournaments.
-   Super Admin creates a tournament and assigns an admin.
-   Match progresses from setup to completion.
-   Corrected delivery updates scorecard and statistics.
-   English/Bangla and light/dark modes work across key flows.

### Security tests

-   Cross-tournament access attempts.
-   Unauthorized scoring attempts.
-   Unauthorized result finalization.
-   Spectator write attempts.
-   Privilege escalation attempts.
-   Exposure of secrets or admin-only data.

## 19. Deployment and environments

Define separate environments for development, testing/staging, and
production where practical.

Document: - Environment variables. - Secret management. - Database
migration process. - Build and release process. - Rollback strategy. -
Backup and restore process. - Monitoring and alerting. - App signing and
store release procedures.

Never commit production credentials or private keys to the repository.

## 20. Open architecture decisions

The following must be verified or decided before the architecture can be
considered final:

-   ORM/data-access approach and PostgreSQL schema/migration strategy.
-   NestJS WebSocket adapter/library and real-time deployment topology.
-   Authentication provider and admin account lifecycle.
-   Image and media storage.
-   Live streaming and replay provider.
-   Push notification provider.
-   Hosting and deployment.
-   Analytics and monitoring.
-   Offline scoring requirements and conflict policy.
-   Detailed cricket-rule coverage.
-   Data retention and backup policy.

For each decision, record: selected option, rationale, owner, date,
risks, and migration implications.

## 21. AI engineering rules

When working on PCL: 1. Read `SOURCE_OF_TRUTH.md` and this file before
major implementation work. 2. Inspect the existing project before
selecting or replacing technologies. 3. Do not assume a technology is in
use because it is common or recommended. 4. Keep product requirements
separate from technical decisions. 5. Mark unresolved decisions as TBD.
6. Do not replace working architecture without explaining the impact and
obtaining approval. 7. Keep scoring calculations in one authoritative
domain implementation. 8. Enforce permissions on the server. 9. Do not
use mock data as production persistence. 10. Update this file when an
approved architecture decision changes.

**Architecture status:** The core stack decisions are approved. Implementation-specific details and actual project dependencies still require inspection; do not treat technology selection as implementation evidence.


## 22. Approved core technology decisions

The product owner has approved the following core stack for PCL:

| Layer | Approved technology |
|---|---|
| Mobile clients | Flutter / Dart |
| Backend API | NestJS on Node.js, written in TypeScript |
| Database | PostgreSQL |
| Real-time communication | WebSockets |

### Required architecture consequences

1. All three Flutter apps call the same NestJS backend API.
2. NestJS is the trusted boundary for authentication, authorization, tournament scoping, validation, scoring rules, and database operations.
3. PostgreSQL is the shared central database; Flutter applications must never connect to it directly or embed database credentials.
4. The backend scoring engine is authoritative. WebSockets distribute backend-confirmed events and state changes to connected clients.
5. Use database transactions for scoring writes and corrections. Define event identity, ordering, deduplication, and reconnect/snapshot behavior for real-time delivery.
6. Keep the ORM, authentication implementation, WebSocket adapter/library, hosting, media, streaming, and push-notification providers as explicit decisions until selected.

Approval of this stack does not imply that the backend, database, or real-time functionality has been implemented or tested.

### Decision record

| Decision | Choice | Status |
|---|---|---|
| Flutter client framework | Flutter / Dart | Approved |
| Backend API | NestJS / Node.js / TypeScript | Approved |
| Database | PostgreSQL | Approved |
| Real-time transport | WebSockets | Approved |
| ORM / Migrations | Prisma (+ explicit SQL `CHECK` / partial unique constraints) | Approved (2026-12-26) |
| Authentication | Self-hosted NestJS (`argon2id` + 15m JWT + rotating refresh tokens) | Approved (2026-12-26) |
| WebSocket adapter | `@nestjs/platform-socket.io` | Approved (2026-12-26) |
| Flutter state / routing | Riverpod (`flutter_riverpod`) + `go_router` | Approved (2026-12-26) |
| Android `applicationId`s | `com.pcl.superadmin`, `com.pcl.tournamentadmin`, `com.pcl.spectator` | Approved (2026-12-26) |
| PostgreSQL hosting target | Supabase (managed PostgreSQL only; backend/Prisma sole connector) | Approved (2026-12-26) |

