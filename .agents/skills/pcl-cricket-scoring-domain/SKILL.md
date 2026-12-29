---
name: pcl-cricket-scoring-domain
description: >-
  Implements and verifies PCL's authoritative backend cricket scoring engine
  including legal/illegal deliveries, extras, wickets, strike rotation, overs,
  innings, fall of wickets, scorecards, delivery corrections, recalculation,
  and match results. Use for any scoring, stats, NRR, or match-rule task.
---

# PCL Cricket Scoring Domain Engineering

## When to Activate
- Designing, coding, reviewing, debugging, or testing any match setup, toss, delivery recording, extra, wicket, over/innings progression, correction/edit, manual adjustment, scorecard, NRR, standings, or result finalization logic.

## Mandatory References
- `source_of_truth/SOURCE_OF_TRUTH (1).md` (§6–10 match lifecycle, setup, live scoring, rules, scorecards, results; §13 stats)
- `source_of_truth/TECHNICAL_ARCHITECTURE (1).md` (§10 scoring engine architecture)
- `docs/DOMAIN_RULES.md` (§1 delivery classification matrix, core invariants, mandatory test cases)

## Core Non-Negotiables
- **Backend authority only:** All calculations run inside the NestJS backend within a PostgreSQL transaction. Never trust client-computed scores or totals.
- **No guessing cricket rules:** When a tournament-specific edge case is ambiguous (e.g., free-hit rules, wicket eligibility on wide/no-ball, no-ball + bye bowler charge, retired hurt, DLS/rain interruption, last-batter-standing, Super Over tie-breakers), explicitly flag and confirm it before coding.
- **Single authoritative event log:** Every delivery is an ordered, uniquely identified event (`innings_id`, `sequence_no`, `idempotency_key`).
- **Deterministic recalculation:** Editing or voiding any past delivery replays and recalculates totals, wickets, legal balls, overs (`O.B`), extras, batter figures, bowler figures (including maidens), fall of wickets, batting pair, strike rotation, CRR/RRR, and match/tournament stats atomically.
- **Distinguishable manual updates:** Authorized manual adjustments carry explicit audit metadata (`actor_id`, `reason`, `timestamp`, `delta`) and never fabricate fake ball-by-ball deliveries.

## Workflow
1. Check match state guards: toss/setup complete, players belong to participating teams, match not already completed, bowler eligible (max overs & no consecutive overs unless rule overrides).
2. Classify the delivery strictly against `docs/DOMAIN_RULES.md` (legal ball?, batter ball?, run attribution, extra type, wicket eligibility).
3. Persist delivery + wicket/extras atomically inside a DB transaction using `idempotency_key` deduplication.
4. Recompute derived innings state, overs, strike rotation (odd runs + end-of-over + odd runs on final ball of over), FOW, CRR/RRR, and innings-completion checks (all-out, max overs, target chased).
5. Support tied matches via Super Over or explicit authorized resolution recorded in result & scorecard.
6. After finalizing or correcting a match, recompute player, team (`M, W, L, T, NR, Pts, NRR`), and tournament statistics.

## Validation & Testing
Verify every mandatory scenario in `docs/DOMAIN_RULES.md` with deterministic unit + transactional DB fixtures (stored under `tests/` when created):
- Dot ball, `1/2/3/4/6`, strike rotation (odd runs, end-of-over, odd runs on last ball)
- Wide (+ extra runs), No-ball (+ bat runs, bye/leg-bye, free hit), Bye, Leg-bye, Penalty
- All dismissals: bowled, caught, LBW, run-out (including on wide/no-ball), stumped (including on wide), hit wicket, retired hurt/out
- Bowler max overs, consecutive-over prevention, maidens, FOW, all-out, mid-over chase win
- Tied match + Super Over, editing delivery #3 of over 2 mid-innings, idempotent duplicate delivery submission
