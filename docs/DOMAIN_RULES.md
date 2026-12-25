# PCL — Domain Rules & System Invariants

Focused engineering reference for the two highest-risk PCL subsystems: the **Authoritative Cricket Scoring Engine** and **Security / Multi-Tournament Isolation**.

---

## 1. Cricket Scoring Engine Invariants (Backend Only)

All calculations run inside the NestJS backend scoring module inside a database transaction. Flutter clients submit intent commands and render backend-confirmed snapshots.

### Delivery Classification Matrix

| Event | Legal Ball? | Counts Toward Batter Balls? | Run Attribution | Extra Type |
|---|---|---|---|---|
| `0, 1, 2, 3, 4, 6` | Yes | Yes | Runs off bat → batter + team | None |
| `Wide` | No | No | `1` wide penalty (+ any additional runs run/boundary as wides) → team & bowler conceded | `WIDE` |
| `No-ball` (bat) | No | Yes | `1` no-ball → extra + runs off bat → batter; all → team & bowler conceded | `NO_BALL` |
| `No-ball` (bye/leg-bye) | No | Yes | `1` no-ball + bye/leg-bye → extras/team; clarify bowler charge rule in Phase 6 | `NO_BALL` |
| `Bye` | Yes | Yes | Runs → team extras only (not batter, not bowler conceded) | `BYE` |
| `Leg bye` | Yes | Yes | Runs → team extras only (not batter, not bowler conceded) | `LEG_BYE` |
| `Penalty` | Per rule | No | Penalty runs → team extras only (not batter, not bowler conceded) | `PENALTY` |

> **Action before Phase 6 coding:** Confirm exact PCL tournament-rule variations (free-hit on no-ball, wicket eligibility per extra type, retired hurt vs out, DLS/rain interruption, last-batter-standing, Super Over rules).

### Core Engine Invariants

1. **Single authoritative event log:** Ordered, uniquely identified deliveries per innings (`innings_id`, `sequence_no`, `idempotency_key`). Never store contradictory independent totals.
2. **Corrections trigger deterministic recalculation:** Editing or voiding a past delivery MUST replay/recalculate innings total, wickets, legal balls, overs (`O.B`, 6 legal balls = 1 over), extras breakdown, batter figures, bowler figures (including maidens), fall of wickets, current batting pair, strike rotation, CRR/RRR, and match/tournament stats inside one transaction.
3. **Manual adjustments stay distinguishable:** Authorized manual score adjustments must carry an explicit audit record (`reason`, `actor_id`, `timestamp`, `delta`) and must **never** fabricate fake ball-by-ball deliveries.
4. **Match state guards:**
   - Cannot start scoring until toss, decision, batting/bowling teams, both openers, and opening bowler are validated against tournament rosters.
   - Completed matches reject normal scoring writes.
   - Bowler cannot exceed configured max overs per bowler or bowl consecutive overs (unless tournament rule explicitly overrides).
5. **Derived statistics consistency:** Player and team standings (`M, W, L, T, NR, Pts, NRR`) derive strictly from finalized/valid match records and recompute on authorized corrections.
6. **Mandatory test cases (minimum before Phase 6 exits):** Dot ball, 1/2/3/4/6, strike rotation (odd runs + end of over + odd runs on last ball of over), wide + extra runs, no-ball + boundary + free hit, bye/leg-bye, every dismissal type (bowled, caught, LBW, run-out on wide/no-ball, stumped on wide, hit wicket), fall of wickets, bowler max overs, all-out, chase completion mid-over, tied match + Super Over, editing delivery #3 of over 2 mid-innings, idempotent duplicate delivery submission.

---

## 2. Authorization & Multi-Tournament Isolation Matrix

Every protected endpoint MUST verify: `authenticated actor -> role -> tournament resolution -> assignment -> granular permission -> entity tournament ownership -> operation -> audit log`.

| Action | Spectator | Tournament Admin (unassigned) | Tournament Admin (assigned) | Super Admin |
|---|---|---|---|---|
| View public tournaments, matches, scores, stats, replays | Allowed | Allowed | Allowed | Allowed |
| Create/archive tournaments, manage platform settings | Denied | Denied | Denied | Allowed |
| Add admins & assign tournament permissions | Denied | Denied | Denied | Allowed |
| Manage teams, players, groups, manual qualification | Denied | Denied | Only if permission granted | Allowed |
| Manage fixtures, toss, match setup, scoring, commentary | Denied | Denied | Only if permission granted | Allowed |
| Edit previous delivery / manual score update | Denied | Denied | Only if permission granted + audited | Allowed + audited |
| Start/end broadcast, finalize match result | Denied | Denied | Only if permission granted + audited | Allowed + audited |

### Cross-Entity Validation Rules
- Match Team A and Team B MUST belong to the match's `tournament_id`.
- Group membership MUST reference teams in the same `tournament_id`.
- Playing XI, batters, and bowlers MUST belong to the matching team roster.
- Public queries MUST exclude unpublished/draft/archived-private records and all admin account metadata.

---

## 3. WebSocket Event Contract Baseline

Define exact payload schemas during Phase 7 (once adapter is approved):
- **Room scoping:** Per-match (`match:{matchId}`) and per-tournament (`tournament:{tournamentId}`) channels.
- **Required envelope fields:** `eventId` (unique), `eventType`, `matchId`, `tournamentId`, `sequenceNo`, `occurredAt` (ISO-8601 UTC), `payload`.
- **Event types:** `match.status_changed`, `delivery.recorded`, `delivery.corrected`, `innings.changed`, `wicket.recorded`, `commentary.published`, `match.finalized`, `broadcast.status_changed`.
- **Reconnect guarantee:** Clients deduplicate by `eventId`, detect gaps via `sequenceNo`, and fetch the authoritative REST match snapshot after reconnect.
- **Trust rule:** WebSocket clients subscribe read-only to broadcast updates unless authenticated & authorized; scoring mutations go through validated, idempotent backend commands.
