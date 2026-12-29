# PCL --- Source of Truth

## Projonmo Cricket League \| Canonical Product Definition

**Document type:** Master product specification\
**Product:** PCL (Projonmo Cricket League)\
**Platforms:** Android (three separate Flutter applications)\
**Languages:** English and Bangla\
**Themes:** Light and dark\
**Product status:** Canonical reference for product design, development,
and testing

------------------------------------------------------------------------

## 1. Product overview

PCL is a mobile-first, multi-tournament cricket management and spectator
platform. It brings tournament administration, team and player
management, fixtures, match setup, live scoring, commentary, scorecards,
statistics, live broadcasting, and replays across three separate Android applications backed by one shared platform.

PCL is both the reusable platform and the name of its first tournament,
Projonmo Cricket League. The product must not be designed or implemented
as a single-tournament-only application.

### Product vision

-   Give organizers tools to create and manage cricket tournaments.
-   Give tournament administrators tools to operate matches and update
    scores.
-   Give teams and players structured profiles and statistics.
-   Let spectators browse tournaments and follow matches without
    creating accounts.
-   Keep tournament information and match data consistent across the
    application.

### Core principles

1.  Multi-tournament architecture.
2.  Role-based access control.
3.  Accurate cricket scoring and statistics.
4.  Public, account-free spectator access.
5.  Mobile-first usability.
6.  English and Bangla localization.
7.  Light and dark theme support.
8.  Consistent data across all screens.

## 2. User roles and permissions

PCL has three roles.

### 2.1 Super Admin

The Super Admin has platform-wide authority.

Responsibilities and capabilities: - Create, edit, publish, archive, and
manage tournaments. - Add and manage Tournament Admins. - Assign
administrators to one or more tournaments. - Configure permissions for
each administrator. - Access and manage all tournaments. - Manage teams,
players, groups, fixtures, match setup, scoring, results, and
broadcasts. - View platform-wide activity and statistics. - Manage
platform-level settings.

### 2.2 Tournament Admin

A Tournament Admin is assigned by the Super Admin to one or more
tournaments.

Capabilities, subject to assigned permissions: - Manage assigned
tournament information. - Create and edit teams and player rosters. -
Create groups and assign teams. - Select teams that qualify for knockout
stages. - Create and manage fixtures. - Configure match rules. - Conduct
toss and complete match setup. - Operate ball-by-ball and manual
scoring. - Record wickets and commentary. - Use voice typing for
commentary in Bangla or English. - Start and manage live broadcasts. -
Finalize match results. - Review tournament statistics.

Tournament Admins must not access unassigned tournaments or actions
outside their permissions. Enforce permissions on the backend/data
layer, not only by hiding interface controls.

### 2.3 Spectator

Spectators are public, read-only users. They do not need to register,
log in, or create accounts.

Spectators can: - Browse available tournaments. - View tournament
details, teams, and player profiles. - Browse upcoming, live, and
completed matches. - Follow live scores and ball-by-ball commentary. -
View scorecards and match results. - Explore player, team, group, and
tournament statistics. - Watch available live broadcasts and completed
replays. - View tournament announcements.

Spectators cannot modify tournament or match data and must not see
administrative controls.

## 3. Separate Android applications and navigation

PCL consists of three independently installable Android applications. Build all three with Flutter. Each app has its own app entry point, package/application identity, branding treatment where appropriate, navigation, and role-specific user experience. They share the same backend, domain rules, data model, and approved design system. Do not combine the three apps into one installable app with a role switcher.

### 3.1 PCL Spectator application

This is the public-facing app. Spectators can browse public tournament information without registration or login. It must not contain administrative screens or privileged controls.

### 3.2 PCL Tournament Admin application

This app is for authenticated Tournament Admins. Administrators can manage only tournaments assigned to them and only the capabilities granted by their permissions. One administrator may manage multiple assigned tournaments.

### 3.3 PCL Super Admin application

This app is for authenticated Super Admins and provides platform-wide management of tournaments, administrators, permissions, and all tournament operations.

### Navigation within each application

### Spectator app bottom navigation

  -----------------------------------------------------------------------
  Destination                         Purpose
  ----------------------------------- -----------------------------------
  Home                                Featured tournaments, live matches,
                                      upcoming matches, recent results

  Matches                             Upcoming, live, and completed
                                      fixtures

  Tournaments                         Browse all available tournaments

  Stats                               Player, team, and tournament
                                      statistics

  More                                Language, theme, settings, and
                                      additional information
  -----------------------------------------------------------------------

### Tournament Admin app navigation

Use bottom navigation with secondary navigation or a drawer.

  Destination   Purpose
  ------------- ----------------------------------------------------------
  Dashboard     Overview of assigned tournament activity
  Matches       Fixtures, match setup, scoring, and results
  Teams         Team and player management
  More          Groups, statistics, commentary, broadcasts, and settings

Provide a clear tournament switcher when an administrator manages
multiple tournaments.

### Super Admin app navigation

  Destination   Purpose
  ------------- ----------------------------------------
  Overview      Platform-wide dashboard
  Tournaments   Create and manage tournaments
  Admins        Manage administrators and permissions
  More          Platform settings and additional tools

The Super Admin must be able to open and manage any tournament.

## 4. Tournament management

The platform must support multiple independent tournaments, subject to
infrastructure capacity. Each tournament has its own: - Information and
branding. - Assigned administrators and permissions. - Teams and player
rosters. - Groups and tournament stages. - Fixtures and matches. - Match
configurations, scores, and results. - Tournament-specific statistics. -
Announcements. - Broadcasts and replays.

Tournament information should include name, logo or cover image,
description, organizer, start and end dates, venues, status,
participating teams, format, overs, and rules.

Tournament statuses: **Upcoming, Ongoing, Completed, Archived**.

### Tournament formats and groups

The initial required format is **Group Stage → Knockout Stage → Final**.
The architecture should permit additional formats later.

Administrators can: - Create groups such as Group A, B, C, and D. -
Assign or move teams manually. - Edit group information. - View group
standings. - Manually select qualifying teams. - Advance selected teams
to knockout stages.

Manual qualification is the initial required behavior; do not silently
replace it with automatic qualification.

## 5. Team and player management

### Teams

A team belongs to a tournament and has a name, logo, description,
roster, and performance information. Support matches played, wins,
losses, points, and net run rate where applicable.

There is no fixed product-level team limit; practical limits depend on
infrastructure.

### Players

Each player profile supports: - Name and photograph. - Jersey number. -
Matches played. - Total runs and wickets. - Batting average and strike
rate. - Bowling economy. - Batting style. - Bowling style. - Playing
role (for example batter, bowler, all-rounder, or wicketkeeper).

Distinguish tournament-specific statistics from any future career-wide
statistics. Statistics must be derived from valid match records and
recalculated after authorized corrections.

## 6. Fixtures and match lifecycle

Administrators manually create fixtures with: - Tournament and stage. -
Team A and Team B. - Date and time. - Venue. - Configured overs. - Match
status.

Primary match statuses: - **Upcoming:** not started. - **Live:** in
progress. - **Completed:** finalized.

Match details shown to spectators should include teams, logos,
date/time, venue, stage, status, current or final score, result,
scorecard, commentary, and available broadcast/replay.

## 7. Match setup and toss

Before live scoring begins, the administrator must: 1. Select batting
and bowling teams. 2. Record the toss. 3. Select the toss-winning team.
4. Select the decision: bat or bowl. 5. Select both opening batters. 6.
Select the opening bowler. 7. Confirm match configuration. 8. Start the
match.

Validate that selected players belong to the correct teams. Do not start
live scoring until required setup is complete.

## 8. Live scoring

Live scoring is a core product capability. Support both: -
**Ball-by-ball scoring:** record each delivery as an event. - **Manual
score update:** make an authorized correction or update when necessary.

Manual changes must be identifiable and must not silently corrupt the
ball-by-ball history.

### Supported events

  Event        Meaning
  ------------ ------------------------------------
  0, 1, 2, 3   Runs scored
  4            Boundary
  6            Six
  Wide         Wide delivery
  No-ball      No-ball delivery
  Bye          Bye runs
  Leg bye      Leg-bye runs
  Wicket       Wicket event
  Penalty      Penalty runs and applicable extras

The scoring engine must distinguish legal and illegal deliveries and
apply the configured cricket rules to extras and over progression.

Display over sequences such as `4, 1, 0, W, 2, 6`. The live match view
should show innings score, wickets, overs, current run rate, required
run rate when relevant, batting and bowling teams, current batters, and
current bowler.

### Wickets

Record the dismissed batter and incoming batter, plus the applicable
dismissal type. Update wickets, batter and bowler figures where
applicable, batting pair, fall of wickets, and innings state.

### Commentary and voice typing

Administrators can add, edit, and publish short text commentary. Voice
typing must support Bangla and English and produce editable text before
publication.

### Editing previous deliveries

Authorized administrators can edit previous ball entries. Recalculate
all dependent values, including score, extras, wickets, batter figures,
bowler figures, over progression, scorecard, and live match state. Avoid
duplicate events and preserve correction history where supported.

## 9. Match rules and outcomes

Match configuration must support: - Custom total overs, including
examples such as 5, 8, 10, 12, 15, and 20. - Innings count. - Powerplay
overs. - Maximum overs per bowler. - Extra-run and dismissal rules. -
Super Over settings. - Match-specific rules.

Support tied matches and resolution through a Super Over or an
administrator-decided result. Record the chosen resolution in the result
and scorecard.

## 10. Scorecards and results

### Batting scorecard

Show batter, runs, balls faced, fours, sixes, strike rate, and dismissal
information.

### Bowling scorecard

Show bowler, overs, maidens where applicable, runs conceded, wickets,
economy, wides, and no-balls where applicable.

### Match summary

Show totals, wickets, overs, extras breakdown, fall of wickets, innings
summaries, and result.

### Finalizing a match

An authorized administrator can finalize the winning team, result type,
Player of the Match, final scorecard, and statistics updates. Only
authorized users can finalize or correct results. Completed matches must
not continue normal live scoring.

## 11. Live broadcast and replays

Authorized administrators can use the phone camera and microphone to
start and end a live match broadcast. Spectators can watch an available
stream inside PCL.

When a broadcast ends, save it as a replay when recording and storage
infrastructure are available. Associate each stream and replay with the
correct match.

Live streaming, playback, recording, and storage require appropriate
media infrastructure. A frontend-only implementation must not claim
these capabilities are operational.

## 12. Notifications

Required notification events: - Match starting soon. - Match started. -
Wicket. - Match completed. - Fixture reminders. - Tournament
announcements.

Include relevant match and tournament context and prevent duplicate
notifications for the same event. Spectator browsing must not require an
account. Any device-level notification subscription must be designed
without making spectator registration mandatory.

## 13. Statistics

Provide player, team, group, and tournament statistics.

Player statistics include matches, runs, wickets, batting average,
strike rate, and bowling economy.

Team statistics include matches, wins, losses, points, net run rate
where applicable, and performance.

Tournament statistics include standings, group standings, results, top
run scorers, top wicket takers, and other relevant leaders.

All statistics must derive from valid records and remain consistent
after authorized corrections.

## 14. Dashboards

### Spectator home

Prioritize featured tournaments, live matches, upcoming matches, recent
results, highlights, top performers, and announcements. Make all
available tournaments discoverable.

### Tournament Admin dashboard

Show assigned tournament selector, team/player counts,
upcoming/live/completed matches, recent activity, and shortcuts to
common management and scoring actions.

### Super Admin dashboard

Show tournament counts and statuses, administrator count, recent
platform activity, and shortcuts to tournament and administrator
management.

## 15. Localization and themes

Support English and Bangla throughout navigation, labels, buttons,
system messages, and important interface content. Use centralized
localization resources rather than hardcoded UI strings.

Support light and dark themes. Maintain readable contrast, hierarchy,
and consistent component behavior in both themes.

## 16. Design direction

Use the established **Modern Sports Hybrid** direction: modern, premium,
athletic, professional, dynamic, and data-focused. Use dark and light
surfaces, vibrant team colors, premium cards, strong typography, and
sports-inspired visual elements.

Maintain a consistent color, typography, spacing, icon, card, button,
status, and navigation system. Do not give all roles the same
interface: - Spectators need quick access to matches, scores, teams, and
statistics. - Tournament Admins need efficient operational tools and
fast scoring workflows. - Super Admins need platform-wide management and
permission controls.

## 17. Core data relationships

-   **Platform:** contains tournaments and platform administrators.
-   **Tournament:** has assigned administrators, teams, groups, stages,
    fixtures, matches, statistics, and announcements.
-   **Team:** belongs to a tournament, has players, and participates in
    matches.
-   **Player:** belongs to a team roster and accumulates match-derived
    statistics.
-   **Match:** belongs to a tournament, references participating teams,
    and contains innings, delivery events, commentary, scorecards,
    results, and optional broadcast/replay media.
-   **Administrator:** has a role, may be assigned to multiple
    tournaments, and has configurable permissions.

Use stable identifiers and valid relationships. Do not rely on display
names as unique identifiers. Keep tournament data isolated.

## 18. Security and data integrity

-   Authenticate Super Admins and Tournament Admins.
-   Enforce role and tournament permissions on the backend/data layer.
-   Keep spectator access read-only.
-   Never store passwords as plaintext.
-   Never hardcode sensitive credentials in frontend code.
-   Validate administrative operations on the server.
-   Restrict scoring changes and result finalization to authorized
    users.
-   Preserve an auditable history of important corrections where
    supported.
-   Prevent duplicate scoring events and inconsistent match state.
-   Ensure data from separate tournaments cannot leak across records or
    views.

Any development credentials are temporary setup credentials only. Never
expose them in UI, source code, or public documentation.

## 19. Important user journeys

### Spectator

Open PCL → browse tournaments → select a tournament → explore teams and
fixtures → open a match → follow score and commentary → view scorecard →
watch available live stream/replay → explore statistics.

No spectator login is required.

### Tournament Admin

Log in → select assigned tournament → manage teams and players → create
groups and fixtures → configure match rules → open match → complete toss
and setup → start scoring → record deliveries, wickets, and commentary →
optionally broadcast → finalize result → review scorecard and
statistics.

### Super Admin

Log in → open platform dashboard → create/manage tournaments → add
administrators → assign tournament access and permissions → monitor
activity → access any tournament for authorized management.

## 20. Out of scope unless explicitly approved

Do not make these mandatory features without product-owner approval: -
Mandatory spectator accounts or registration. - Ticket purchasing or
tournament entry payments. - Betting or gambling. - Player transfer
marketplace. - Social networking or direct messaging. - Separate
web-based administration dashboard. - Automatic team qualification
replacing manual qualification.

## 21. Approved technology stack

The approved core technology stack for PCL is:

| Layer | Selected technology | Responsibility |
|---|---|---|
| Mobile applications | Flutter / Dart | Three separate Android applications |
| Backend API | NestJS / Node.js / TypeScript | Shared API, authentication, authorization, and business logic |
| Database | PostgreSQL | Central persistent relational database shared by all three apps |
| Real-time communication | WebSockets | Live match scores, commentary, and match-state updates |

All three Flutter applications communicate with the shared NestJS backend. The backend is the only application layer that connects to PostgreSQL; Flutter clients must not connect directly to the database.

The backend must own authoritative cricket scoring, validation, permissions, and persistent writes. WebSocket messages distribute trusted backend events and must not make client-supplied score state authoritative.

Specific ORM, WebSocket library/adapter, hosting provider, authentication implementation, media/streaming provider, and notification provider remain open decisions unless separately approved. Selecting the core stack does not mean these components have already been implemented.

## 22. Android and Flutter requirements

- Deliver three separate Android applications: PCL Spectator, PCL Tournament Admin, and PCL Super Admin.
- Build all three applications using Flutter and Dart.
- Maintain separate application entry points and Android application/package identities for each app.
- Share common Flutter packages or modules for reusable UI components, API clients, localization, theme tokens, and domain models where appropriate.
- Keep role-specific screens, navigation, and capabilities isolated to the correct application.
- Use the shared backend as the authority for authentication, permissions, scoring, and persistent data.
- The spectator app must allow public browsing without requiring an account. Admin apps require secure authentication.
- iOS is not part of the currently confirmed delivery scope unless the product owner approves it later.

## 23. Future-proofing

Design the core architecture so it can later support additional cricket
formats, tournament formats, analytics, rankings, organizers, broadcast
capabilities, notification preferences, offline scoring/synchronization,
and additional languages.

Offline scoring and synchronization are future considerations, not a
confirmed initial requirement. If implemented, handle duplicate events
and conflicting updates safely.

## 24. AI development rules

When designing, implementing, debugging, or extending PCL:

1.  Treat this file as the canonical product specification.
2.  Preserve the multi-tournament architecture.
3.  Preserve the three roles and their access boundaries.
4.  Preserve account-free, read-only spectator access.
5.  Preserve role-specific navigation.
6.  Follow configured cricket rules and scoring behavior.
7.  Maintain relationships among tournaments, teams, players, matches,
    and statistics.
8.  Maintain the Modern Sports Hybrid design direction.
9.  Preserve English, Bangla, light mode, and dark mode.
10. Reuse existing approved components and patterns.
11. Do not remove approved functionality without permission.
12. Do not replace real functionality with static mockups.
13. Do not claim backend-dependent features work when only a visual
    interface exists.
14. If a requirement is unclear, identify the ambiguity instead of
    making a major silent assumption.
15. Update this file when an approved product-level requirement changes.

### Conflict priority

1.  Explicit new instruction from the product owner.
2.  This Source of Truth.
3.  Existing approved architecture and functional behavior.
4.  Imported Google Stitch designs.
5.  AI-generated assumptions or suggestions.

A visual design does not prove that its functionality has been
implemented.

## 25. Definition of product completeness

The core product is complete only when these systems work together:
multi-tournament management; Super Admin and Tournament Admin
management; permissions; public spectator experience; teams and players;
groups and stages; fixtures; match setup and toss; configurable rules;
ball-by-ball scoring and correction; commentary and voice typing;
scorecards and results; statistics; live broadcasting and replays;
notifications; localization; themes; and secure persistent data.

### Canonical product definition

**PCL (Projonmo Cricket League) is a multi-tournament cricket management
and spectator platform delivered through three separate Flutter Android apps. It enables Super Admins to
manage the platform, Tournament Admins to operate assigned tournaments,
and spectators to follow cricket without creating accounts. It combines
tournament administration, teams, players, fixtures, live scoring,
commentary, scorecards, statistics, live broadcasting, and replays in
one unified platform (three separate Android applications).**

This file is the canonical product reference for PCL design,
development, testing, and approved feature extensions.


## Change log

| Date | Change | Reason |
|---|---|---|
| 2026-12-25 | Confirmed Flutter/Dart, NestJS/Node.js/TypeScript, PostgreSQL, and WebSockets as the core PCL technology stack. | Product-owner technology decision. |
| 2026-12-26 | Approved Phase 1 ADR (`docs/ADR_PHASE_1.md`): `C-01`–`C-07` resolutions, Prisma ORM, self-hosted NestJS Auth (`argon2id` + JWT + rotating refresh tokens), Socket.IO, Riverpod + `go_router`, and Android IDs `com.pcl.{superadmin,tournamentadmin,spectator}`. Normalized §21–§25 numbering and platform phrasing per `C-07`. | Product-owner Phase 1 approval. |
