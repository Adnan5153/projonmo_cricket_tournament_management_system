-- =============================================================================
-- PCL Phase 2 Initial Migration: 20261226000000_init_pcl_schema
-- Matches: database/prisma/schema.prisma + database/prisma/constraints_and_rls.sql
-- Target: Supabase PostgreSQL 17 (`pcl-dev`)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------

CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'TOURNAMENT_ADMIN');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DEACTIVATED');
CREATE TYPE "TournamentStatus" AS ENUM ('UPCOMING', 'ONGOING', 'COMPLETED', 'ARCHIVED');
CREATE TYPE "TournamentFormat" AS ENUM ('GROUP_KNOCKOUT_FINAL');
CREATE TYPE "StageType" AS ENUM ('GROUP', 'KNOCKOUT', 'SEMI_FINAL', 'FINAL');
CREATE TYPE "PlayerRole" AS ENUM ('BATTER', 'BOWLER', 'ALL_ROUNDER', 'WICKETKEEPER');
CREATE TYPE "MatchStatus" AS ENUM ('UPCOMING', 'LIVE', 'COMPLETED', 'ABANDONED', 'CANCELLED');
CREATE TYPE "TossDecision" AS ENUM ('BAT', 'BOWL');
CREATE TYPE "InningsStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');
CREATE TYPE "ExtraType" AS ENUM ('WIDE', 'NO_BALL', 'BYE', 'LEG_BYE', 'PENALTY');
CREATE TYPE "DismissalType" AS ENUM (
  'BOWLED', 'CAUGHT', 'LBW', 'RUN_OUT', 'STUMPED',
  'HIT_WICKET', 'RETIRED_OUT', 'RETIRED_HURT',
  'OBSTRUCTING_THE_FIELD', 'TIMED_OUT'
);
CREATE TYPE "MatchResultType" AS ENUM (
  'WIN_BY_RUNS', 'WIN_BY_WICKETS', 'TIE_SUPER_OVER',
  'TIE_ADMIN_DECIDED', 'NO_RESULT', 'ABANDONED', 'WALKOVER'
);
CREATE TYPE "LanguageCode" AS ENUM ('EN', 'BN');
CREATE TYPE "CommentarySource" AS ENUM ('MANUAL_TEXT', 'VOICE_CONFIRMED');
CREATE TYPE "BroadcastStatus" AS ENUM ('SCHEDULED', 'LIVE', 'ENDED', 'FAILED');
CREATE TYPE "ReplayStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED', 'REMOVED');
CREATE TYPE "NotificationEventType" AS ENUM (
  'MATCH_STARTING_SOON', 'MATCH_STARTED', 'WICKET',
  'MATCH_COMPLETED', 'FIXTURE_REMINDER', 'TOURNAMENT_ANNOUNCEMENT'
);

-- -----------------------------------------------------------------------------
-- 1. IDENTITY, ACCESS, SESSIONS & PERMISSIONS
-- -----------------------------------------------------------------------------

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL UNIQUE,
  full_name varchar(160) NOT NULL,
  password_hash text NOT NULL,
  role "UserRole" NOT NULL,
  status "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  last_login_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_role_status ON users (role, status);

CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  family_id uuid NOT NULL,
  expires_at timestamptz(6) NOT NULL,
  revoked_at timestamptz(6),
  replaced_by uuid,
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_tokens_user_revoked ON refresh_tokens (user_id, revoked_at);
CREATE INDEX idx_refresh_tokens_family_id ON refresh_tokens (family_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens (expires_at);

CREATE TABLE permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key varchar(80) NOT NULL UNIQUE,
  description varchar(255) NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. TOURNAMENT STRUCTURE & ANNOUNCEMENTS
-- -----------------------------------------------------------------------------

CREATE TABLE tournaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(180) NOT NULL,
  slug varchar(180) NOT NULL UNIQUE,
  description text,
  organizer_name varchar(160),
  logo_url varchar(500),
  cover_image_url varchar(500),
  start_date date,
  end_date date,
  venues_json jsonb,
  format "TournamentFormat" NOT NULL DEFAULT 'GROUP_KNOCKOUT_FINAL',
  default_overs integer NOT NULL DEFAULT 20,
  default_innings_count integer NOT NULL DEFAULT 2,
  rules_json jsonb,
  status "TournamentStatus" NOT NULL DEFAULT 'UPCOMING',
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_tournaments_status_public ON tournaments (status, is_public);

CREATE TABLE tournament_admin_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT uq_taa_tournament_user UNIQUE (tournament_id, user_id)
);
CREATE INDEX idx_taa_user_active ON tournament_admin_assignments (user_id, is_active);

CREATE TABLE admin_permission_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES tournament_admin_assignments(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT uq_apa_assignment_permission UNIQUE (assignment_id, permission_id)
);

CREATE TABLE tournament_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name varchar(100) NOT NULL,
  stage_type "StageType" NOT NULL,
  display_order integer NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT uq_tournament_stages_id_tournament UNIQUE (id, tournament_id),
  CONSTRAINT uq_tournament_stages_order UNIQUE (tournament_id, display_order)
);

CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  stage_id uuid NOT NULL,
  name varchar(80) NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_groups_stage_tournament FOREIGN KEY (stage_id, tournament_id)
    REFERENCES tournament_stages(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT uq_groups_id_tournament UNIQUE (id, tournament_id),
  CONSTRAINT uq_groups_tournament_stage_name UNIQUE (tournament_id, stage_id, name)
);

-- -----------------------------------------------------------------------------
-- 3. TEAMS, PLAYERS & ROSTERS
-- -----------------------------------------------------------------------------

CREATE TABLE teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name varchar(140) NOT NULL,
  short_name varchar(12) NOT NULL,
  logo_url varchar(500),
  description text,
  accent_color varchar(16),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT uq_teams_id_tournament UNIQUE (id, tournament_id),
  CONSTRAINT uq_teams_tournament_name UNIQUE (tournament_id, name)
);
CREATE INDEX idx_teams_tournament_id ON teams (tournament_id);

CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(160) NOT NULL,
  full_name_bn varchar(160),
  photo_url varchar(500),
  batting_style varchar(60),
  bowling_style varchar(60),
  playing_role "PlayerRole" NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE team_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  team_id uuid NOT NULL,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  jersey_number integer,
  is_captain boolean NOT NULL DEFAULT false,
  is_keeper boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  joined_at timestamptz(6) NOT NULL DEFAULT now(),
  left_at timestamptz(6),
  CONSTRAINT fk_team_players_team_tournament FOREIGN KEY (team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE CASCADE
);
CREATE INDEX idx_team_players_t_team_active ON team_players (tournament_id, team_id, is_active);
CREATE INDEX idx_team_players_player_id ON team_players (player_id);

CREATE TABLE group_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  group_id uuid NOT NULL,
  team_id uuid NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_group_teams_group_tournament FOREIGN KEY (group_id, tournament_id)
    REFERENCES groups(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_group_teams_team_tournament FOREIGN KEY (team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT uq_group_teams_group_team UNIQUE (group_id, team_id)
);
CREATE INDEX idx_group_teams_tournament_group ON group_teams (tournament_id, group_id);

CREATE TABLE qualification_selections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  target_stage_id uuid NOT NULL,
  team_id uuid NOT NULL,
  selected_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  notes varchar(400),
  selected_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_qual_stage_tournament FOREIGN KEY (target_stage_id, tournament_id)
    REFERENCES tournament_stages(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_qual_team_tournament FOREIGN KEY (team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT uq_qual_tournament_stage_team UNIQUE (tournament_id, target_stage_id, team_id)
);

CREATE TABLE announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  created_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  title_en varchar(200) NOT NULL,
  title_bn varchar(200),
  body_en text NOT NULL,
  body_bn text,
  published_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_announcements_tournament_pub ON announcements (tournament_id, published_at DESC);

-- -----------------------------------------------------------------------------
-- 4. MATCHES, TOSS, PLAYING XI & INNINGS
-- -----------------------------------------------------------------------------

CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  stage_id uuid NOT NULL,
  group_id uuid,
  team_a_id uuid NOT NULL,
  team_b_id uuid NOT NULL,
  match_number integer,
  venue varchar(200) NOT NULL,
  scheduled_at timestamptz(6) NOT NULL,
  overs_per_innings integer NOT NULL,
  innings_count integer NOT NULL DEFAULT 2,
  powerplay_overs integer,
  max_overs_per_bowler integer,
  rules_json jsonb,
  status "MatchStatus" NOT NULL DEFAULT 'UPCOMING',
  setup_completed_at timestamptz(6),
  started_at timestamptz(6),
  completed_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_matches_stage_tournament FOREIGN KEY (stage_id, tournament_id)
    REFERENCES tournament_stages(id, tournament_id) ON DELETE RESTRICT,
  CONSTRAINT fk_matches_group_tournament FOREIGN KEY (group_id, tournament_id)
    REFERENCES groups(id, tournament_id) ON DELETE SET NULL,
  CONSTRAINT fk_matches_team_a_tournament FOREIGN KEY (team_a_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT,
  CONSTRAINT fk_matches_team_b_tournament FOREIGN KEY (team_b_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT,
  CONSTRAINT uq_matches_id_tournament UNIQUE (id, tournament_id)
);
CREATE INDEX idx_matches_tournament_status_sched ON matches (tournament_id, status, scheduled_at);
CREATE INDEX idx_matches_status_sched ON matches (status, scheduled_at);

CREATE TABLE tosses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  match_id uuid NOT NULL UNIQUE,
  winner_team_id uuid NOT NULL,
  decision "TossDecision" NOT NULL,
  recorded_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_tosses_match_tournament FOREIGN KEY (match_id, tournament_id)
    REFERENCES matches(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_tosses_winner_tournament FOREIGN KEY (winner_team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT
);

CREATE TABLE playing_xi_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  match_id uuid NOT NULL,
  team_id uuid NOT NULL,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  batting_order integer,
  is_captain boolean NOT NULL DEFAULT false,
  is_keeper boolean NOT NULL DEFAULT false,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_pxi_match_tournament FOREIGN KEY (match_id, tournament_id)
    REFERENCES matches(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_pxi_team_tournament FOREIGN KEY (team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT,
  CONSTRAINT uq_pxi_match_player UNIQUE (match_id, player_id)
);
CREATE INDEX idx_pxi_match_team ON playing_xi_entries (match_id, team_id);

CREATE TABLE innings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  match_id uuid NOT NULL,
  innings_number integer NOT NULL,
  is_super_over boolean NOT NULL DEFAULT false,
  batting_team_id uuid NOT NULL,
  bowling_team_id uuid NOT NULL,
  opening_batter1_id uuid REFERENCES players(id) ON DELETE RESTRICT,
  opening_batter2_id uuid REFERENCES players(id) ON DELETE RESTRICT,
  opening_bowler_id uuid REFERENCES players(id) ON DELETE RESTRICT,
  max_overs integer NOT NULL,
  target_runs integer,
  total_runs integer NOT NULL DEFAULT 0,
  total_wickets integer NOT NULL DEFAULT 0,
  legal_balls integer NOT NULL DEFAULT 0,
  extras_total integer NOT NULL DEFAULT 0,
  extras_wides integer NOT NULL DEFAULT 0,
  extras_no_balls integer NOT NULL DEFAULT 0,
  extras_byes integer NOT NULL DEFAULT 0,
  extras_leg_byes integer NOT NULL DEFAULT 0,
  extras_penalty integer NOT NULL DEFAULT 0,
  status "InningsStatus" NOT NULL DEFAULT 'NOT_STARTED',
  version integer NOT NULL DEFAULT 0,
  started_at timestamptz(6),
  completed_at timestamptz(6),
  CONSTRAINT fk_innings_match_tournament FOREIGN KEY (match_id, tournament_id)
    REFERENCES matches(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_innings_batting_team FOREIGN KEY (batting_team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT,
  CONSTRAINT fk_innings_bowling_team FOREIGN KEY (bowling_team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT,
  CONSTRAINT uq_innings_id_match UNIQUE (id, match_id),
  CONSTRAINT uq_innings_match_number UNIQUE (match_id, innings_number)
);
CREATE INDEX idx_innings_match_status ON innings (match_id, status);

-- -----------------------------------------------------------------------------
-- 5. AUTHORITATIVE SCORING ENGINE, COMMENTARY, RESULTS & AUDIT
-- -----------------------------------------------------------------------------

CREATE TABLE deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  match_id uuid NOT NULL,
  sequence_no integer NOT NULL,
  idempotency_key varchar(120) NOT NULL,
  over_number integer NOT NULL,
  ball_in_over integer NOT NULL,
  striker_id uuid NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  non_striker_id uuid NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  bowler_id uuid NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  runs_off_bat integer NOT NULL DEFAULT 0,
  extra_type "ExtraType",
  extra_runs integer NOT NULL DEFAULT 0,
  is_legal_ball boolean NOT NULL,
  is_free_hit boolean NOT NULL DEFAULT false,
  is_voided boolean NOT NULL DEFAULT false,
  correction_note varchar(500),
  recorded_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  corrected_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  recorded_at timestamptz(6) NOT NULL DEFAULT now(),
  corrected_at timestamptz(6),
  CONSTRAINT fk_deliveries_innings_match FOREIGN KEY (innings_id, match_id)
    REFERENCES innings(id, match_id) ON DELETE CASCADE,
  CONSTRAINT uq_deliveries_innings_idempotency UNIQUE (innings_id, idempotency_key)
);
CREATE INDEX idx_deliveries_innings_seq ON deliveries (innings_id, sequence_no);
CREATE INDEX idx_deliveries_match_recorded ON deliveries (match_id, recorded_at DESC);

CREATE TABLE wickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id uuid NOT NULL UNIQUE REFERENCES deliveries(id) ON DELETE CASCADE,
  dismissal_type "DismissalType" NOT NULL,
  dismissed_batter_id uuid NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  fielder_id uuid REFERENCES players(id) ON DELETE RESTRICT,
  incoming_batter_id uuid REFERENCES players(id) ON DELETE RESTRICT,
  fall_order integer NOT NULL,
  team_score_at_fall integer NOT NULL,
  overs_text_at_fall varchar(12) NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE manual_score_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  match_id uuid NOT NULL,
  runs_delta integer NOT NULL DEFAULT 0,
  wickets_delta integer NOT NULL DEFAULT 0,
  legal_balls_delta integer NOT NULL DEFAULT 0,
  reason varchar(500) NOT NULL,
  created_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_msa_innings_match FOREIGN KEY (innings_id, match_id)
    REFERENCES innings(id, match_id) ON DELETE CASCADE
);
CREATE INDEX idx_msa_innings_created ON manual_score_adjustments (innings_id, created_at);

CREATE TABLE commentaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  innings_id uuid REFERENCES innings(id) ON DELETE CASCADE,
  delivery_id uuid REFERENCES deliveries(id) ON DELETE SET NULL,
  author_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  language "LanguageCode" NOT NULL DEFAULT 'EN',
  source "CommentarySource" NOT NULL DEFAULT 'MANUAL_TEXT',
  body text NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_commentaries_match_pub_created ON commentaries (match_id, is_published, created_at DESC);

CREATE TABLE match_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  match_id uuid NOT NULL UNIQUE,
  winner_team_id uuid,
  result_type "MatchResultType" NOT NULL,
  margin_text varchar(200),
  player_of_the_match_id uuid REFERENCES players(id) ON DELETE SET NULL,
  resolution_note varchar(500),
  finalized_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  finalized_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_results_match_tournament FOREIGN KEY (match_id, tournament_id)
    REFERENCES matches(id, tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_results_winner_tournament FOREIGN KEY (winner_team_id, tournament_id)
    REFERENCES teams(id, tournament_id) ON DELETE RESTRICT
);

CREATE TABLE player_match_performances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  innings_id uuid NOT NULL,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  batting_runs integer NOT NULL DEFAULT 0,
  balls_faced integer NOT NULL DEFAULT 0,
  fours integer NOT NULL DEFAULT 0,
  sixes integer NOT NULL DEFAULT 0,
  is_out boolean NOT NULL DEFAULT false,
  dismissal_text varchar(180),
  balls_bowled integer NOT NULL DEFAULT 0,
  maidens integer NOT NULL DEFAULT 0,
  runs_conceded integer NOT NULL DEFAULT 0,
  wickets_taken integer NOT NULL DEFAULT 0,
  wides_conceded integer NOT NULL DEFAULT 0,
  no_balls_conceded integer NOT NULL DEFAULT 0,
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_pmp_innings_match FOREIGN KEY (innings_id, match_id)
    REFERENCES innings(id, match_id) ON DELETE CASCADE,
  CONSTRAINT uq_pmp_innings_player UNIQUE (innings_id, player_id)
);
CREATE INDEX idx_pmp_player_id ON player_match_performances (player_id);
CREATE INDEX idx_pmp_match_id ON player_match_performances (match_id);

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid REFERENCES tournaments(id) ON DELETE SET NULL,
  match_id uuid REFERENCES matches(id) ON DELETE SET NULL,
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action varchar(100) NOT NULL,
  entity_type varchar(60) NOT NULL,
  entity_id uuid NOT NULL,
  reason varchar(500),
  before_json jsonb,
  after_json jsonb,
  occurred_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_tournament_occurred ON audit_events (tournament_id, occurred_at DESC);
CREATE INDEX idx_audit_match_occurred ON audit_events (match_id, occurred_at DESC);
CREATE INDEX idx_audit_entity ON audit_events (entity_type, entity_id);

-- -----------------------------------------------------------------------------
-- 6. BROADCASTS, REPLAYS & ACCOUNT-FREE NOTIFICATIONS
-- -----------------------------------------------------------------------------

CREATE TABLE broadcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  started_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  provider varchar(60) NOT NULL,
  provider_stream_id varchar(200) NOT NULL,
  playback_url varchar(500),
  status "BroadcastStatus" NOT NULL DEFAULT 'SCHEDULED',
  started_at timestamptz(6),
  ended_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_broadcasts_match_status ON broadcasts (match_id, status);

CREATE TABLE replays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  broadcast_id uuid NOT NULL REFERENCES broadcasts(id) ON DELETE CASCADE,
  provider_asset_id varchar(200) NOT NULL,
  playback_url varchar(500),
  duration_seconds integer,
  status "ReplayStatus" NOT NULL DEFAULT 'PROCESSING',
  available_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_replays_broadcast_status ON replays (broadcast_id, status);

CREATE TABLE notification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid REFERENCES tournaments(id) ON DELETE SET NULL,
  match_id uuid REFERENCES matches(id) ON DELETE SET NULL,
  event_type "NotificationEventType" NOT NULL,
  dedupe_key varchar(180) NOT NULL UNIQUE,
  payload_json jsonb NOT NULL,
  sent_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX idx_notification_events_match_type ON notification_events (match_id, event_type);

CREATE TABLE device_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_token varchar(512) NOT NULL,
  platform varchar(20) NOT NULL DEFAULT 'android',
  topic varchar(120) NOT NULL,
  language "LanguageCode" NOT NULL DEFAULT 'EN',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT uq_device_subscriptions_token_topic UNIQUE (device_token, topic)
);
CREATE INDEX idx_device_subscriptions_topic_active ON device_subscriptions (topic, is_active);

-- -----------------------------------------------------------------------------
-- 7. CHECK CONSTRAINTS & PARTIAL UNIQUE INDEXES
-- -----------------------------------------------------------------------------

ALTER TABLE matches
  ADD CONSTRAINT chk_matches_distinct_teams CHECK (team_a_id <> team_b_id),
  ADD CONSTRAINT chk_matches_overs_positive CHECK (overs_per_innings > 0 AND overs_per_innings <= 100),
  ADD CONSTRAINT chk_matches_innings_count CHECK (innings_count >= 1 AND innings_count <= 4),
  ADD CONSTRAINT chk_matches_powerplay_range CHECK (powerplay_overs IS NULL OR (powerplay_overs >= 0 AND powerplay_overs <= overs_per_innings)),
  ADD CONSTRAINT chk_matches_max_bowler_overs CHECK (max_overs_per_bowler IS NULL OR (max_overs_per_bowler > 0 AND max_overs_per_bowler <= overs_per_innings));

ALTER TABLE innings
  ADD CONSTRAINT chk_innings_distinct_teams CHECK (batting_team_id <> bowling_team_id),
  ADD CONSTRAINT chk_innings_number_positive CHECK (innings_number >= 1),
  ADD CONSTRAINT chk_innings_non_negative_totals CHECK (
    total_runs >= 0
    AND total_wickets >= 0
    AND total_wickets <= 10
    AND legal_balls >= 0
    AND extras_total >= 0
    AND extras_wides >= 0
    AND extras_no_balls >= 0
    AND extras_byes >= 0
    AND extras_leg_byes >= 0
    AND extras_penalty >= 0
  ),
  ADD CONSTRAINT chk_innings_extras_sum CHECK (
    extras_total = extras_wides + extras_no_balls + extras_byes + extras_leg_byes + extras_penalty
  );

ALTER TABLE deliveries
  ADD CONSTRAINT chk_deliveries_sequence_positive CHECK (sequence_no >= 1),
  ADD CONSTRAINT chk_deliveries_distinct_batters CHECK (striker_id <> non_striker_id),
  ADD CONSTRAINT chk_deliveries_runs_non_negative CHECK (runs_off_bat >= 0 AND extra_runs >= 0),
  ADD CONSTRAINT chk_deliveries_over_non_negative CHECK (over_number >= 0 AND ball_in_over >= 0 AND ball_in_over <= 6),
  ADD CONSTRAINT chk_deliveries_extra_runs_consistency CHECK (
    (extra_type IS NULL AND extra_runs = 0) OR (extra_type IS NOT NULL AND extra_runs >= 0)
  );

ALTER TABLE wickets
  ADD CONSTRAINT chk_wickets_fall_order CHECK (fall_order >= 1 AND fall_order <= 10),
  ADD CONSTRAINT chk_wickets_score_non_negative CHECK (team_score_at_fall >= 0);

ALTER TABLE team_players
  ADD CONSTRAINT chk_team_players_jersey_range CHECK (jersey_number IS NULL OR (jersey_number >= 0 AND jersey_number <= 999)),
  ADD CONSTRAINT chk_team_players_dates CHECK (left_at IS NULL OR left_at >= joined_at);

ALTER TABLE player_match_performances
  ADD CONSTRAINT chk_pmp_non_negative CHECK (
    batting_runs >= 0 AND balls_faced >= 0 AND fours >= 0 AND sixes >= 0
    AND balls_bowled >= 0 AND maidens >= 0 AND runs_conceded >= 0
    AND wickets_taken >= 0 AND wides_conceded >= 0 AND no_balls_conceded >= 0
  );

CREATE UNIQUE INDEX uq_deliveries_active_sequence
  ON deliveries (innings_id, sequence_no)
  WHERE is_voided = false;

CREATE UNIQUE INDEX uq_innings_single_in_progress
  ON innings (match_id)
  WHERE status = 'IN_PROGRESS';

CREATE UNIQUE INDEX uq_team_players_active_member
  ON team_players (team_id, player_id)
  WHERE is_active = true;

CREATE UNIQUE INDEX uq_team_players_active_jersey
  ON team_players (team_id, jersey_number)
  WHERE is_active = true AND jersey_number IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 8. SUPABASE HARDENING: ENABLE RLS WITH ZERO PUBLIC POLICIES
-- NestJS backend (Prisma) connects server-side as the sole data boundary.
-- -----------------------------------------------------------------------------

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users', 'refresh_tokens', 'permissions', 'tournament_admin_assignments',
    'admin_permission_assignments', 'audit_events', 'tournaments',
    'tournament_stages', 'groups', 'group_teams', 'qualification_selections',
    'announcements', 'teams', 'players', 'team_players', 'matches', 'tosses',
    'playing_xi_entries', 'innings', 'deliveries', 'wickets',
    'manual_score_adjustments', 'commentaries', 'match_results',
    'player_match_performances', 'broadcasts', 'replays',
    'notification_events', 'device_subscriptions'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;
