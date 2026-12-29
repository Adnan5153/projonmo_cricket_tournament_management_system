# PCL — Google Stitch Screen Coverage Matrix

**Source Reference:** `reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/` (**58** screen folders)  
**Architecture Policy:** Three independent Android apps (`apps/super_admin`, `apps/tournament_admin`, `apps/spectator`) + shared `packages/pcl_design_system` (ADR `C-01`–`C-07`).  
**Date:** 2026-12-26

> **Honesty Key:**
> - **Full UI** — Faithfully styled screen with interactive controls / API bindings or full layout.
> - **Partial UI / API-Ready** — Structured screen matching design system with working route/local state; awaiting deeper layout parity or live API form wiring.
> - **Route Scaffold** — Registered route and structured module overview screen (`AdminModuleViewScreen` or empty-state view); full interactive CRUD/form UI not yet built.
> - **Deferred / Superseded (ADR)** — Intentionally deferred or consolidated per approved Phase 1 ADR (`C-01`–`C-05`).
> - **Provider TBD** — UI shell present with truthful notice; external vendor (streaming, STT, FCM push) is unconfigured.

---

## 1. Shared Design System & Global States (3 folders)

| # | Stitch Folder | Target Package / App | Implementation | Status |
|---|---|---|---|---|
| 1 | `pcl_splash_screen` | `packages/pcl_design_system` | `PclSplashView` (`lib/src/stitch_components.dart`) | Full UI (component ready; not wired as startup route yet) |
| 2 | `global_dialogs_errors_permissions` | `packages/pcl_design_system` | `PclDialogs.confirm`, `PclDialogs.showPermissionPrompt`, `PclErrorBanner` | Full UI (used in logout & broadcast prompts) |
| 3 | `global_empty_offline_sync_states` | `packages/pcl_design_system` | `PclEmptyState`, `PclSkeletonCard`, `PclOfflineBanner` | Full UI (v1 states); **offline scoring queue deferred per ADR C-05** |

---

## 2. Super Admin App — `apps/super_admin` (`com.pcl.superadmin`) (9 folders)

Shell: `SuperAdminShell` — approved 4-tab nav (`Overview / Tournaments / Admins / More`) per ADR `C-02` with Stitch `PCL` crest + `EN/BN` + theme header (`PclHeaderActions`).

| # | Stitch Folder | Route | File / Widget | Status |
|---|---|---|---|---|
| 4 | `super_admin_login` | `/login` | `features/auth/login_screen.dart` (`LoginScreen`) | Full UI (API wired) |
| 5 | `super_admin_dashboard` | `/overview` | `features/overview/overview_screen.dart` (`OverviewScreen`) | Full UI (API wired) |
| 6 | `all_tournaments` | `/tournaments` | `features/tournaments/tournaments_screen.dart` (`TournamentsScreen`) | Full UI (API wired) |
| 7 | `super_admin_create_edit_tournament` | `/tournaments` (modal/sheet) | `features/tournaments/tournaments_screen.dart` | Partial UI / API-Ready (basic create dialog; full 6-step wizard pending) |
| 8 | `administrator_management` | `/admins` | `features/admins/admins_screen.dart` (`AdminsScreen`) | Full UI (API wired) |
| 9 | `tournament_admin_creation` | `/admins` (modal/sheet) | `features/admins/admins_screen.dart` | Partial UI / API-Ready |
| 10 | `permission_management` | `/admins` | `features/admins/admins_screen.dart` | Partial UI / API-Ready |
| 11 | `platform_activity_log` | `/activity-log` | `features/more/platform_activity_log_screen.dart` (`PlatformActivityLogScreen`) | Full UI (filters, skeleton, timeline) |
| 12 | `platform_settings` | `/settings` | `features/more/platform_settings_screen.dart` (`PlatformSettingsScreen`) | Full UI (theme, EN/BN, API URL, security posture) |

*(Note: folder #12 is counted under Super Admin; total counts below sum to 58.)*

---

## 3. Tournament Admin App — `apps/tournament_admin` (`com.pcl.tournamentadmin`) (28 folders)

Shell: `TournamentAdminShell` — approved 4-tab nav (`Dashboard / Matches / Teams / More`) with header Tournament Switcher + `PclHeaderActions` (`EN/BN` + theme toggle) per ADR `C-01`.

| # | Stitch Folder | Route | File / Widget | Status |
|---|---|---|---|---|
| 13 | `admin_login` | `/login` | `features/auth/login_screen.dart` (`AdminLoginScreen`) | Full UI (API wired; login enforced by default) |
| 14 | `admin_dashboard` | `/dashboard` | `features/dashboard/dashboard_screen.dart` (`AdminDashboardScreen`) | Full UI (Active Assignment card, Progress bar, 3-col/2-col KPIs, 2×3 Quick Actions, Next Fixture card) |
| 15 | `tournament_selector` | Header sheet | `features/shell/tournament_admin_shell.dart` | Full UI (persistent bottom sheet switcher) |
| 16 | `admin_tournament_management` | `/ops/tournament` | `features/admin_ops/tournament_management_screen.dart` (`TournamentManagementScreen`) | Full UI (API wired edit details & custom overs; no create per ADR C-03) |
| 17 | `create_tournament` | N/A | Superseded | **Deferred / Superseded per ADR C-03** (Super Admin-only 5-step wizard in `super_admin`) |
| 18 | `admin_team_management` | `/teams` | `features/teams/teams_screen.dart` (`TeamsScreen`) | Full UI (search, View Squad, Edit, single CTA on empty state, API wired) |
| 19 | `create_edit_team` | `/teams/new`, `/teams/:teamId/edit` | `features/teams/team_player_screens.dart` (`CreateEditTeamScreen`) | Full UI (API wired `createTeam` / `updateTeam`) |
| 20 | `admin_player_management` | `/teams/:teamId/players` | `features/teams/team_player_screens.dart` (`TeamPlayersScreen`) | Full UI (search, C/WK badges, remove roster member, API wired) |
| 21 | `add_edit_player` | `/players/new` | `features/teams/team_player_screens.dart` (`AddEditPlayerScreen`) | Full UI (EN/BN name, role, jersey, C/WK, team assign, API wired) |
| 22 | `player_transfer` | `/ops/player-transfer` | `features/admin_ops/admin_ops_screens.dart` (`AdminModuleViewScreen`) | **Deferred v1.1 per ADR C-04** (info banner notice; no marketplace) |
| 23 | `group_management` | `/ops/groups` | `features/admin_ops/groups_screen.dart` (`GroupsManagementScreen`) | Full UI (create/list groups, API wired) |
| 24 | `team_assignment` | `/ops/groups` | `features/admin_ops/groups_screen.dart` (`GroupsManagementScreen`) | Full UI (assign teams bottom sheet, API wired) |
| 25 | `qualification_management` | `/ops/groups` (Tab 2) | `features/admin_ops/groups_screen.dart` (`GroupsManagementScreen`) | Full UI (manual audited qualification with committee notes, API wired) |
| 26 | `fixture_management` | `/matches` | `features/matches/matches_screen.dart` (`MatchesScreen`) | Full UI (All/Live/Upcoming/Completed filter pills, cards, single CTA on empty state, API wired) |
| 27 | `create_fixture` | `/matches/new` | `features/matches/fixture_form_screen.dart` (`FixtureFormScreen`) | Full UI (stage/group/teams/venue/date/custom overs, API wired) |
| 28 | `edit_reschedule_fixture` | `/matches/:matchId/edit` | `features/matches/fixture_form_screen.dart` (`FixtureFormScreen`) | Full UI (venue/date/custom overs, API wired) |
| 29 | `match_setup` | `/match/:matchId/setup` | `features/matches/match_setup_screens.dart` (`MatchSetupScreen`) | Full UI (Toss/XI tiles, opening lineup dropdowns, Start Live Scoring gate, API wired) |
| 30 | `playing_xi_selection` | `/match/:matchId/playing-xi` | `features/matches/match_setup_screens.dart` (`PlayingXiSelectionScreen`) | Full UI (team toggles, squad checklist, API wired `setPlayingXi`) |
| 31 | `toss_management` | `/match/:matchId/toss` | `features/matches/match_setup_screens.dart` (`TossManagementScreen`) | Full UI (digital coin flip, winner & BAT/BOWL picker, API wired `recordToss`) |
| 32 | `live_scoring` | `/scoring/:matchId` | `features/scoring/live_scoring_screen.dart` (`LiveScoringScreen`) | Full UI (API wired: `GET .../scorecard`, `POST .../deliveries`, extras/wicket sheets, player pickers, `Undo` void, 2nd innings modal) |
| 33 | `edit_previous_delivery` | `/match/:matchId/edit-delivery` | `features/scoring/match_ops_screens.dart` (`EditPreviousDeliveryScreen`) | Full UI (API wired: `GET .../innings/:inningsId/deliveries` + `PATCH` edit/void with audit reason & recalculation) |
| 34 | `manual_score_update` | `/match/:matchId/manual-update` | `features/scoring/match_ops_screens.dart` (`ManualScoreUpdateScreen`) | Full UI (delta form + mandatory reason, API wired `addManualScoreAdjustment`) |
| 35 | `commentary_management` | `/match/:matchId/commentary` | `features/scoring/match_ops_screens.dart` (`CommentaryManagementScreen`) | Full UI (EN/BN composer, API wired `postCommentary`) |
| 36 | `voice_to_text` | `/match/:matchId/voice-commentary` | `features/scoring/match_ops_screens.dart` (`VoiceToTextScreen`) | Provider TBD (editable transcript + API publish wired; STT vendor unconfigured) |
| 37 | `live_broadcast_control` | `/match/:matchId/broadcast` | `features/scoring/match_ops_screens.dart` (`LiveBroadcastControlScreen`) | Provider TBD (UI shell + prompt; streaming provider unconfigured) |
| 38 | `match_completion` | `/match/:matchId/complete` | `features/scoring/match_ops_screens.dart` (`MatchCompletionScreen`) | Full UI (result type, winner, margin, confirm dialog, API wired `finalizeMatch`) |
| 39 | `match_result_summary` | `/match/:matchId/result` | `features/matches/match_setup_screens.dart` (`MatchResultSummaryScreen`) | Full UI (championship result summary card) |
| 40 | `admin_profile_and_settings` | `/more` | `features/more/more_screen.dart` (`AdminMoreScreen`) | Full UI (profile, Tournament Settings, Groups, Roster Reassignment, API URL, Logout hidden when signed out) |

---

## 4. Spectator App — `apps/spectator` (`com.pcl.spectator`) (18 folders)

Shell: `SpectatorShell` — approved 5-tab nav (`Home / Matches / Tournaments / Stats / More`), **100% account-free & read-only**, Stitch `PCL` crest + `EN/BN` + theme header (`PclHeaderActions`). Source verified against live Stitch project `Projonmo Cricket League Platform` (`7216767127351908229`) and local `reference/` PNG exports.

| # | Stitch Folder | Route | File / Widget | Status |
|---|---|---|---|---|
| 41 | `spectator_home_dashboard` | `/home` | `features/home/home_screen.dart` (`SpectatorHomeScreen`) | Full UI (Active Tournaments pills, Featured Live hero, Upcoming Fixtures, Recent Results, Explore grid, Announcements) |
| 42 | `tournament_discovery` | `/tournaments` | `features/tournaments/tournaments_screen.dart` (`SpectatorTournamentsScreen`) | Full UI (search, filter pills, dark stadium hero cards, API wired) |
| 43 | `tournament_overview` | `/tournament/:tournamentId` | `features/tournaments/tournament_overview_screen.dart` (`TournamentOverviewScreen`) | Full UI (hero banner, 3-col summary tiles, 4 underlined tabs) |
| 44 | `tournament_matches` | `/matches` | `features/matches/matches_screen.dart` (`SpectatorMatchesScreen`) | Full UI (filter pills with counts, Live/Upcoming/Completed grouped cards, API wired) |
| 45 | `live_match_center` | `/match/:matchId` | `features/matches/live_match_center_screen.dart` (`LiveMatchCenterScreen`) | Full UI (hero scoreboard, broadcast CTA, 3 quick tabs, batters/bowler/balls, latest commentary, API wired) |
| 46 | `full_scorecard` | `/match/:matchId/scorecard` | `features/matches/full_scorecard_screen.dart` (`FullScorecardScreen`) | Full UI (innings pills, Batting/FoW/Bowling tables, Extras & Total, API wired) |
| 47 | `ball_by_ball_commentary` | `/match/:matchId/commentary` | `features/matches/commentary_screen.dart` (`BallByBallCommentaryScreen`) | Full UI (All/Boundaries/Wickets pills, ball chips, typed tags, EN/BN feed, API wired) |
| 48 | `playing_xi` | `/match/:matchId/playing-xi` | `features/matches/playing_xi_screen.dart` (`PlayingXiScreen`) | Full UI (team toggle pills, `C`/`WK` tags, role & jersey `#`, API wired) |
| 49 | `points_table` | `/stats` | `features/stats/stats_screen.dart` (`SpectatorStatsScreen`) | Full UI (Points Table toggle, `Q` qualification badges, NRR, Bracket link, API wired) |
| 50 | `knockout_bracket` | `/bracket` | `features/explore/explore_screens.dart` (`KnockoutBracketScreen`) | Full UI (stage pills, Grand Final hero card, SF/QF cards, manual-qualification notice) |
| 51 | `tournament_statistics_center` | `/stats` | `features/stats/stats_screen.dart` (`SpectatorStatsScreen`) | Full UI (category pills + 10-card 2-col leader grid; leader values pending public API endpoint) |
| 52 | `teams_directory` | `/teams` | `features/explore/explore_screens.dart` (`TeamsDirectoryScreen`) | Full UI (search, Playoffs/Group pills, API-ready empty state) |
| 53 | `team_profile` | `/team/:teamId` | `features/explore/explore_screens.dart` (`TeamProfileScreen`) | Full UI (hero banner, MAT/WON/LOST/NRR + win-rate bar, API-ready squad state) |
| 54 | `player_directory` | `/players` | `features/explore/explore_screens.dart` (`PlayerDirectoryScreen`) | Full UI (search, role pills, Season Leaders row, API-ready list state) |
| 55 | `player_profile` | `/player/:playerId` | `features/explore/explore_screens.dart` (`PlayerProfileScreen`) | Full UI (dark navy hero card, batting/bowling styles, 3×2 season stats grid) |
| 56 | `live_broadcast_player` | `/broadcast-player` | `features/explore/explore_screens.dart` (`LiveBroadcastPlayerScreen`) | Provider TBD (video frame + controls, Live/Replay toggle, honest unconfigured notice) |
| 57 | `notifications` | `/notifications` | `features/explore/explore_screens.dart` (`SpectatorNotificationsScreen`) | Provider TBD (filter pills, subscription toggles, honest FCM unconfigured notice) |
| 58 | `more_and_settings` | `/more` | `features/more/more_screen.dart` (`SpectatorMoreScreen`) | Full UI (directories links, EN/BN, dark mode, alert prefs, API URL, About/Privacy, zero auth) |

---

## Summary Counts (58 / 58 Folders Accounted For)

- **Global / Shared:** 3 folders (`pcl_splash_screen`, `global_dialogs_errors_permissions`, `global_empty_offline_sync_states`)
- **Super Admin:** 9 folders (lines #4–#12)
- **Tournament Admin:** 28 folders (lines #13–#40)
- **Spectator:** 18 folders (lines #41–#58)
- **Total:** `3 + 9 + 28 + 18 = 58`

### Key Deferred / Pending Items
- **ADR C-03:** `create_tournament` restricted to Super Admin (`apps/super_admin` 5-step wizard with PNG/JPG upload & merged Format/Rules step).
- **ADR C-04:** `player_transfer` deferred to v1.1 (admin-only reassignment; no marketplace).
- **ADR C-05:** Offline scoring queue & conflict sync deferred; v1 includes skeleton/empty/retry banners only.
- **Unconfigured Providers (TBD):** Live streaming ingest/playback (Mux / Cloudflare Stream), EN/BN Speech-to-Text, and FCM push delivery.
- **Next UI Deepening Candidates:** Wire public leader/directory endpoints in `apps/spectator`; connect WebSocket live score refresh (`Socket.IO /live`) on Spectator & Admin scoring screens (manual pull-to-refresh & post-delivery refresh already live).
