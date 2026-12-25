import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STATIC_DIR = path.join(
  __dirname,
  'reference',
  'stitch_projonmo_cricket_league_platform',
  'stitch_projonmo_cricket_league_platform'
);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Maps legacy relative filenames referenced in the exported Stitch HTML screens
// to their actual folder names under STATIC_DIR.
const ROUTE_MAP = Object.freeze({
  'AdminAddEditPlayer.html': 'add_edit_player',
  'AdminCommentaryManagement.html': 'commentary_management',
  'AdminCreateEditTeam.html': 'create_edit_team',
  'AdminCreateFixture.html': 'create_fixture',
  'AdminCreateTournament.html': 'create_tournament',
  'AdminDashboard.html': 'admin_dashboard',
  'AdminEditPreviousDelivery.html': 'edit_previous_delivery',
  'AdminEditRescheduleFixture.html': 'edit_reschedule_fixture',
  'AdminFixtureManagement.html': 'fixture_management',
  'AdminGroupManagement.html': 'group_management',
  'AdminLiveBroadcastControl.html': 'live_broadcast_control',
  'AdminLiveScoring.html': 'live_scoring',
  'AdminLogin.html': 'admin_login',
  'AdminManualScoreUpdate.html': 'manual_score_update',
  'AdminMatchResultSummary.html': 'match_result_summary',
  'AdminMatchSetup.html': 'match_setup',
  'AdminPlayerManagement.html': 'admin_player_management',
  'AdminPlayerTransfer.html': 'player_transfer',
  'AdminPlayingXISelection.html': 'playing_xi_selection',
  'AdminProfileSettings.html': 'admin_profile_and_settings',
  'AdminQualificationManagement.html': 'qualification_management',
  'AdminTeamAssignment.html': 'team_assignment',
  'AdminTeamManagement.html': 'admin_team_management',
  'AdminTossManagement.html': 'toss_management',
  'AdminTournamentManagement.html': 'admin_tournament_management',
  'AdminVoiceToText.html': 'voice_to_text',
  'BallByBallCommentary.html': 'ball_by_ball_commentary',
  'FullScorecard.html': 'full_scorecard',
  'GlobalDialogsPermissions.html': 'global_dialogs_errors_permissions',
  'GlobalEmptySyncStates.html': 'global_empty_offline_sync_states',
  'KnockoutBracket.html': 'knockout_bracket',
  'LiveBroadcastPlayer.html': 'live_broadcast_player',
  'LiveMatchCenter.html': 'live_match_center',
  'MatchCompletion.html': 'match_completion',
  'MoreAndSettings.html': 'more_and_settings',
  'Notifications.html': 'notifications',
  'PclSplashScreen.html': 'pcl_splash_screen',
  'PlayerDirectory.html': 'player_directory',
  'PlayerProfile.html': 'player_profile',
  'PlayingXI.html': 'playing_xi',
  'PointsTable.html': 'points_table',
  'SpectatorHomeDashboard.html': 'spectator_home_dashboard',
  'SuperAdminActivityLog.html': 'platform_activity_log',
  'SuperAdminAdminCreation.html': 'tournament_admin_creation',
  'SuperAdminAdminManagement.html': 'administrator_management',
  'SuperAdminAllTournaments.html': 'all_tournaments',
  'SuperAdminCreateEditTournament.html': 'super_admin_create_edit_tournament',
  'SuperAdminDashboard.html': 'super_admin_dashboard',
  'SuperAdminLogin.html': 'super_admin_login',
  'SuperAdminPermissionManagement.html': 'permission_management',
  'SuperAdminPlatformSettings.html': 'platform_settings',
  'TeamProfile.html': 'team_profile',
  'TeamsDirectory.html': 'teams_directory',
  'TournamentDiscovery.html': 'tournament_discovery',
  'TournamentMatches.html': 'tournament_matches',
  'TournamentOverview.html': 'tournament_overview',
  'TournamentSelector.html': 'tournament_selector',
  'TournamentStatisticsCenter.html': 'tournament_statistics_center',
});

const app = express();
app.disable('x-powered-by');

// Entry route redirects to the original PCL splash screen.
app.get('/', (_req, res) => {
  res.redirect(302, '/pcl_splash_screen/code.html');
});

// Redirect legacy relative HTML links from the exported screens to their real folders
// so relative asset paths (e.g. images/image_1.png) resolve properly.
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }
  const baseName = path.posix.basename(req.path);
  if (Object.prototype.hasOwnProperty.call(ROUTE_MAP, baseName)) {
    const folder = ROUTE_MAP[baseName];
    return res.redirect(302, `/${folder}/code.html`);
  }
  return next();
});

// Serve all exported screens and their local image assets.
app.use(express.static(STATIC_DIR, { dotfiles: 'ignore', index: 'code.html' }));

// Fallback for unknown routes: verify the target exists, otherwise redirect home.
app.use((_req, res) => {
  const splash = path.join(STATIC_DIR, 'pcl_splash_screen', 'code.html');
  if (fs.existsSync(splash)) {
    return res.redirect(302, '/pcl_splash_screen/code.html');
  }
  return res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`PCL static server listening on http://${HOST}:${PORT}`);
});
