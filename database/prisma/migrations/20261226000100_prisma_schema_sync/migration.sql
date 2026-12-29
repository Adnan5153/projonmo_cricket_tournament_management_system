-- =============================================================================
-- PCL Phase 3 Schema Sync Migration: 20261226000100_prisma_schema_sync
-- Aligns Postgres constraints with `prisma validate`:
--   1. Composite UNIQUE (match_id, tournament_id) on tosses & match_results
--   2. fk_matches_group_tournament ON DELETE RESTRICT (prevents nulling tournament_id)
-- =============================================================================

ALTER TABLE tosses
  ADD CONSTRAINT uq_tosses_match_tournament UNIQUE (match_id, tournament_id);

ALTER TABLE match_results
  ADD CONSTRAINT uq_match_results_match_tournament UNIQUE (match_id, tournament_id);

ALTER TABLE matches
  DROP CONSTRAINT fk_matches_group_tournament,
  ADD CONSTRAINT fk_matches_group_tournament
    FOREIGN KEY (group_id, tournament_id)
    REFERENCES groups(id, tournament_id)
    ON DELETE RESTRICT;
