-- =============================================================================
-- PCL Phase 2 — Companion PostgreSQL Constraints, Partial Indexes & Supabase RLS
-- STATUS: APPROVED & APPLIED TO `pcl-dev` (2026-12-26)
--
-- Append to the initial Prisma SQL migration so integrity is enforced at the DB
-- layer (not only inside NestJS services).
-- =============================================================================

-- 1. Match & Innings Integrity Constraints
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

-- 2. Delivery & Wicket Integrity Constraints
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

-- 3. Player Roster & Performance Constraints
ALTER TABLE team_players
  ADD CONSTRAINT chk_team_players_jersey_range CHECK (jersey_number IS NULL OR (jersey_number >= 0 AND jersey_number <= 999)),
  ADD CONSTRAINT chk_team_players_dates CHECK (left_at IS NULL OR left_at >= joined_at);

ALTER TABLE player_match_performances
  ADD CONSTRAINT chk_pmp_non_negative CHECK (
    batting_runs >= 0 AND balls_faced >= 0 AND fours >= 0 AND sixes >= 0
    AND balls_bowled >= 0 AND maidens >= 0 AND runs_conceded >= 0
    AND wickets_taken >= 0 AND wides_conceded >= 0 AND no_balls_conceded >= 0
  );

-- 4. Partial Unique Indexes (active-only invariants)
-- At most one active (non-voided) delivery per (innings_id, sequence_no)
CREATE UNIQUE INDEX uq_deliveries_active_sequence
  ON deliveries (innings_id, sequence_no)
  WHERE is_voided = false;

-- At most one IN_PROGRESS innings per match
CREATE UNIQUE INDEX uq_innings_single_in_progress
  ON innings (match_id)
  WHERE status = 'IN_PROGRESS';

-- At most one active roster entry per player per team
CREATE UNIQUE INDEX uq_team_players_active_member
  ON team_players (team_id, player_id)
  WHERE is_active = true;

-- Unique active jersey number within a team (when specified)
CREATE UNIQUE INDEX uq_team_players_active_jersey
  ON team_players (team_id, jersey_number)
  WHERE is_active = true AND jersey_number IS NOT NULL;

-- 5. Supabase Hardening: Enable RLS with NO anon/authenticated policies
-- NestJS backend (Prisma) connects with a privileged server DB role and is the
-- sole data boundary. Enabling RLS with zero policies blocks all direct
-- PostgREST/Supabase client access by default.
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'refresh_tokens',
    'permissions',
    'tournament_admin_assignments',
    'admin_permission_assignments',
    'audit_events',
    'tournaments',
    'tournament_stages',
    'groups',
    'group_teams',
    'qualification_selections',
    'announcements',
    'teams',
    'players',
    'team_players',
    'matches',
    'tosses',
    'playing_xi_entries',
    'innings',
    'deliveries',
    'wickets',
    'manual_score_adjustments',
    'commentaries',
    'match_results',
    'player_match_performances',
    'broadcasts',
    'replays',
    'notification_events',
    'device_subscriptions'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;
