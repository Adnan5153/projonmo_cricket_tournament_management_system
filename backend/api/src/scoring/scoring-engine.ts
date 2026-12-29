import { DismissalType, ExtraType } from '@prisma/client';

export interface EngineWicketInput {
  dismissalType: DismissalType;
  dismissedBatterId: string;
  fielderId?: string | null;
  incomingBatterId?: string | null;
}

export interface EngineDeliveryInput {
  id: string;
  sequenceNo: number;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  runsOffBat: number;
  extraType: ExtraType | null;
  extraRuns: number;
  isVoided?: boolean;
  wicket?: EngineWicketInput | null;
}

export interface EngineManualAdjustmentInput {
  runsDelta: number;
  wicketsDelta: number;
  legalBallsDelta: number;
}

export interface EngineInningsConfig {
  maxOvers: number;
  maxWickets?: number; // Default 10
  targetRuns?: number | null;
  openingBatter1Id?: string | null;
  openingBatter2Id?: string | null;
  openingBowlerId?: string | null;
  freeHitOnNoBall?: boolean; // Default true
  maxOversPerBowler?: number | null;
}

export interface BatterStats {
  playerId: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string | null;
}

export interface BowlerStats {
  playerId: string;
  ballsBowled: number;
  maidens: number;
  runsConceded: number;
  wicketsTaken: number;
  widesConceded: number;
  noBallsConceded: number;
}

export interface FallOfWicketEntry {
  fallOrder: number;
  dismissedBatterId: string;
  dismissalType: DismissalType;
  teamScoreAtFall: number;
  oversTextAtFall: string;
}

export interface ComputedDeliveryMeta {
  id: string;
  sequenceNo: number;
  overNumber: number; // 0-indexed
  ballInOver: number; // 0..6 legal balls elapsed in current over
  isLegalBall: boolean;
  isFreeHit: boolean;
  displayToken: string; // e.g. '0', '4', 'W', 'Wd', 'Nb+4'
}

export interface ComputedInningsState {
  totalRuns: number;
  totalWickets: number;
  legalBalls: number;
  oversText: string;
  extrasTotal: number;
  extrasWides: number;
  extrasNoBalls: number;
  extrasByes: number;
  extrasLegByes: number;
  extrasPenalty: number;
  currentRunRate: number;
  requiredRunRate: number | null;
  currentStrikerId: string | null;
  currentNonStrikerId: string | null;
  currentBowlerId: string | null;
  lastCompletedOverBowlerId: string | null;
  nextBallIsFreeHit: boolean;
  isCompleted: boolean;
  completionReason: 'ALL_OUT' | 'OVERS_COMPLETED' | 'TARGET_CHASED' | null;
  batters: Map<string, BatterStats>;
  bowlers: Map<string, BowlerStats>;
  fallOfWickets: FallOfWicketEntry[];
  deliveriesMeta: Map<string, ComputedDeliveryMeta>;
  recentOverTokens: string[];
}

export const BOWLER_CREDITED_DISMISSALS = new Set<DismissalType>([
  DismissalType.BOWLED,
  DismissalType.CAUGHT,
  DismissalType.LBW,
  DismissalType.STUMPED,
  DismissalType.HIT_WICKET,
]);

export const DISMISSALS_COUNTING_AS_WICKET = new Set<DismissalType>([
  DismissalType.BOWLED,
  DismissalType.CAUGHT,
  DismissalType.LBW,
  DismissalType.RUN_OUT,
  DismissalType.STUMPED,
  DismissalType.HIT_WICKET,
  DismissalType.RETIRED_OUT,
  DismissalType.OBSTRUCTING_THE_FIELD,
  DismissalType.TIMED_OUT,
]);

export const WIDE_ALLOWED_DISMISSALS = new Set<DismissalType>([
  DismissalType.STUMPED,
  DismissalType.RUN_OUT,
  DismissalType.HIT_WICKET,
  DismissalType.OBSTRUCTING_THE_FIELD,
  DismissalType.RETIRED_HURT,
  DismissalType.RETIRED_OUT,
]);

export const NO_BALL_OR_FREE_HIT_ALLOWED_DISMISSALS = new Set<DismissalType>([
  DismissalType.RUN_OUT,
  DismissalType.OBSTRUCTING_THE_FIELD,
  DismissalType.RETIRED_HURT,
  DismissalType.RETIRED_OUT,
]);

export function formatOvers(legalBalls: number): string {
  const safe = Math.max(0, legalBalls);
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

export function isLegalDelivery(extraType: ExtraType | null): boolean {
  return (
    extraType === null ||
    extraType === ExtraType.BYE ||
    extraType === ExtraType.LEG_BYE
  );
}

export function validateDeliveryLegality(input: {
  runsOffBat: number;
  extraType: ExtraType | null;
  extraRuns: number;
  isFreeHit: boolean;
  wicket?: EngineWicketInput | null;
}): string | null {
  if (input.runsOffBat < 0 || input.extraRuns < 0) {
    return 'Runs cannot be negative';
  }
  if (input.extraType === null && input.extraRuns !== 0) {
    return 'Extra runs must be 0 when extraType is null';
  }
  if (input.extraType === ExtraType.WIDE) {
    if (input.extraRuns < 1) return 'Wide must include at least 1 extra run';
    if (input.runsOffBat !== 0) return 'Runs off the bat cannot be scored on a wide';
  }
  if (input.extraType === ExtraType.NO_BALL && input.extraRuns < 1) {
    return 'No-ball must include at least 1 extra run';
  }
  if (
    (input.extraType === ExtraType.BYE ||
      input.extraType === ExtraType.LEG_BYE ||
      input.extraType === ExtraType.PENALTY) &&
    input.runsOffBat !== 0
  ) {
    return `Runs off the bat must be 0 on ${input.extraType}`;
  }

  if (input.wicket) {
    const dt = input.wicket.dismissalType;
    if (input.extraType === ExtraType.WIDE && !WIDE_ALLOWED_DISMISSALS.has(dt)) {
      return `Dismissal ${dt} is not allowed on a wide`;
    }
    if (
      (input.extraType === ExtraType.NO_BALL || input.isFreeHit) &&
      !NO_BALL_OR_FREE_HIT_ALLOWED_DISMISSALS.has(dt)
    ) {
      return `Dismissal ${dt} is not allowed on a no-ball or free hit`;
    }
  }
  return null;
}

function getOrCreateBatter(map: Map<string, BatterStats>, playerId: string): BatterStats {
  let entry = map.get(playerId);
  if (!entry) {
    entry = {
      playerId,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: null,
    };
    map.set(playerId, entry);
  }
  return entry;
}

function getOrCreateBowler(map: Map<string, BowlerStats>, playerId: string): BowlerStats {
  let entry = map.get(playerId);
  if (!entry) {
    entry = {
      playerId,
      ballsBowled: 0,
      maidens: 0,
      runsConceded: 0,
      wicketsTaken: 0,
      widesConceded: 0,
      noBallsConceded: 0,
    };
    map.set(playerId, entry);
  }
  return entry;
}

function formatDeliveryToken(d: EngineDeliveryInput): string {
  if (d.wicket && DISMISSALS_COUNTING_AS_WICKET.has(d.wicket.dismissalType)) {
    return d.extraType === ExtraType.WIDE
      ? 'Wd+W'
      : d.extraType === ExtraType.NO_BALL
        ? 'Nb+W'
        : 'W';
  }
  if (d.extraType === ExtraType.WIDE) {
    return d.extraRuns > 1 ? `Wd+${d.extraRuns - 1}` : 'Wd';
  }
  if (d.extraType === ExtraType.NO_BALL) {
    return d.runsOffBat > 0 ? `Nb+${d.runsOffBat}` : 'Nb';
  }
  if (d.extraType === ExtraType.BYE) return `${d.extraRuns}B`;
  if (d.extraType === ExtraType.LEG_BYE) return `${d.extraRuns}LB`;
  if (d.extraType === ExtraType.PENALTY) return `P+${d.extraRuns}`;
  return String(d.runsOffBat);
}

/**
 * Pure, deterministic replay of an innings' ordered deliveries + manual adjustments.
 * Calling this on every record/edit/void guarantees zero state drift.
 */
export function computeInningsState(
  config: EngineInningsConfig,
  deliveries: ReadonlyArray<EngineDeliveryInput>,
  manualAdjustments: ReadonlyArray<EngineManualAdjustmentInput> = [],
): ComputedInningsState {
  const maxWickets = config.maxWickets ?? 10;
  const freeHitEnabled = config.freeHitOnNoBall ?? true;

  const batters = new Map<string, BatterStats>();
  const bowlers = new Map<string, BowlerStats>();
  const fallOfWickets: FallOfWicketEntry[] = [];
  const deliveriesMeta = new Map<string, ComputedDeliveryMeta>();

  if (config.openingBatter1Id) getOrCreateBatter(batters, config.openingBatter1Id);
  if (config.openingBatter2Id) getOrCreateBatter(batters, config.openingBatter2Id);
  if (config.openingBowlerId) getOrCreateBowler(bowlers, config.openingBowlerId);

  let totalRuns = 0;
  let totalWickets = 0;
  let legalBalls = 0;
  let extrasWides = 0;
  let extrasNoBalls = 0;
  let extrasByes = 0;
  let extrasLegByes = 0;
  let extrasPenalty = 0;

  let currentStrikerId = config.openingBatter1Id ?? null;
  let currentNonStrikerId = config.openingBatter2Id ?? null;
  let currentBowlerId = config.openingBowlerId ?? null;
  let lastCompletedOverBowlerId: string | null = null;
  let nextBallIsFreeHit = false;

  // Maiden tracking for the current over (counts only runs charged to bowler)
  let currentOverBowlerRuns = 0;
  let currentOverTokens: string[] = [];

  const activeDeliveries = deliveries
    .filter((d) => !d.isVoided)
    .slice()
    .sort((a, b) => a.sequenceNo - b.sequenceNo);

  for (const d of activeDeliveries) {
    const isFreeHit = nextBallIsFreeHit;
    const isLegal = isLegalDelivery(d.extraType);
    const overNumber = Math.floor(legalBalls / 6);
    const ballInOver = isLegal ? (legalBalls % 6) + 1 : legalBalls % 6;

    const striker = getOrCreateBatter(batters, d.strikerId);
    getOrCreateBatter(batters, d.nonStrikerId);
    const bowler = getOrCreateBowler(bowlers, d.bowlerId);

    currentStrikerId = d.strikerId;
    currentNonStrikerId = d.nonStrikerId;
    currentBowlerId = d.bowlerId;

    // 1. Run & extra attribution
    let runsForStrikeSwap = 0;
    if (d.extraType === null) {
      totalRuns += d.runsOffBat;
      striker.runs += d.runsOffBat;
      striker.ballsFaced += 1;
      if (d.runsOffBat === 4) striker.fours += 1;
      if (d.runsOffBat === 6) striker.sixes += 1;
      bowler.runsConceded += d.runsOffBat;
      currentOverBowlerRuns += d.runsOffBat;
      runsForStrikeSwap = d.runsOffBat;
    } else if (d.extraType === ExtraType.WIDE) {
      totalRuns += d.extraRuns;
      extrasWides += d.extraRuns;
      bowler.runsConceded += d.extraRuns;
      bowler.widesConceded += d.extraRuns;
      currentOverBowlerRuns += d.extraRuns;
      runsForStrikeSwap = Math.max(0, d.extraRuns - 1);
    } else if (d.extraType === ExtraType.NO_BALL) {
      totalRuns += d.extraRuns + d.runsOffBat;
      extrasNoBalls += d.extraRuns;
      striker.runs += d.runsOffBat;
      striker.ballsFaced += 1;
      if (d.runsOffBat === 4) striker.fours += 1;
      if (d.runsOffBat === 6) striker.sixes += 1;
      bowler.runsConceded += d.extraRuns + d.runsOffBat;
      bowler.noBallsConceded += 1;
      currentOverBowlerRuns += d.extraRuns + d.runsOffBat;
      runsForStrikeSwap = d.runsOffBat;
    } else if (d.extraType === ExtraType.BYE) {
      totalRuns += d.extraRuns;
      extrasByes += d.extraRuns;
      striker.ballsFaced += 1;
      runsForStrikeSwap = d.extraRuns;
    } else if (d.extraType === ExtraType.LEG_BYE) {
      totalRuns += d.extraRuns;
      extrasLegByes += d.extraRuns;
      striker.ballsFaced += 1;
      runsForStrikeSwap = d.extraRuns;
    } else if (d.extraType === ExtraType.PENALTY) {
      totalRuns += d.extraRuns;
      extrasPenalty += d.extraRuns;
    }

    // 2. Legal ball & over progression
    if (isLegal) {
      legalBalls += 1;
      bowler.ballsBowled += 1;
    }

    // 3. Free-hit state carry-over
    if (freeHitEnabled) {
      if (d.extraType === ExtraType.NO_BALL) {
        nextBallIsFreeHit = true;
      } else if (isLegal) {
        nextBallIsFreeHit = false;
      }
      // Wide after a no-ball preserves nextBallIsFreeHit = true
    }

    // 4. Wicket & fall of wickets
    if (d.wicket) {
      const dismissed = getOrCreateBatter(batters, d.wicket.dismissedBatterId);
      if (DISMISSALS_COUNTING_AS_WICKET.has(d.wicket.dismissalType)) {
        totalWickets += 1;
        dismissed.isOut = true;
        dismissed.dismissalText = d.wicket.dismissalType;
        if (BOWLER_CREDITED_DISMISSALS.has(d.wicket.dismissalType)) {
          bowler.wicketsTaken += 1;
        }
        fallOfWickets.push({
          fallOrder: totalWickets,
          dismissedBatterId: d.wicket.dismissedBatterId,
          dismissalType: d.wicket.dismissalType,
          teamScoreAtFall: totalRuns,
          oversTextAtFall: formatOvers(legalBalls),
        });
      } else {
        dismissed.dismissalText = d.wicket.dismissalType;
      }

      if (d.wicket.incomingBatterId) {
        getOrCreateBatter(batters, d.wicket.incomingBatterId);
        if (currentStrikerId === d.wicket.dismissedBatterId) {
          currentStrikerId = d.wicket.incomingBatterId;
        } else if (currentNonStrikerId === d.wicket.dismissedBatterId) {
          currentNonStrikerId = d.wicket.incomingBatterId;
        }
      }
    }

    // 5. Strike swap on odd runs
    if (runsForStrikeSwap % 2 === 1 && currentStrikerId && currentNonStrikerId) {
      [currentStrikerId, currentNonStrikerId] = [currentNonStrikerId, currentStrikerId];
    }

    const token = formatDeliveryToken(d);
    currentOverTokens.push(token);

    deliveriesMeta.set(d.id, {
      id: d.id,
      sequenceNo: d.sequenceNo,
      overNumber,
      ballInOver,
      isLegalBall: isLegal,
      isFreeHit,
      displayToken: token,
    });

    // 6. End-of-over handling (6th legal ball)
    if (isLegal && legalBalls % 6 === 0) {
      if (currentOverBowlerRuns === 0) {
        bowler.maidens += 1;
      }
      lastCompletedOverBowlerId = d.bowlerId;
      currentOverBowlerRuns = 0;
      currentOverTokens = [];
      if (currentStrikerId && currentNonStrikerId) {
        [currentStrikerId, currentNonStrikerId] = [currentNonStrikerId, currentStrikerId];
      }
    }
  }

  // 7. Apply distinguishable manual score adjustments (never fabricates deliveries!)
  for (const adj of manualAdjustments) {
    totalRuns = Math.max(0, totalRuns + adj.runsDelta);
    totalWickets = Math.min(maxWickets, Math.max(0, totalWickets + adj.wicketsDelta));
    legalBalls = Math.max(0, legalBalls + adj.legalBallsDelta);
  }

  const extrasTotal =
    extrasWides + extrasNoBalls + extrasByes + extrasLegByes + extrasPenalty;
  const maxLegalBalls = config.maxOvers * 6;
  const currentRunRate =
    legalBalls > 0 ? Number(((totalRuns * 6) / legalBalls).toFixed(2)) : 0;

  let requiredRunRate: number | null = null;
  if (config.targetRuns !== null && config.targetRuns !== undefined) {
    const remainingRuns = Math.max(0, config.targetRuns - totalRuns);
    const remainingBalls = maxLegalBalls - legalBalls;
    if (remainingRuns === 0) {
      requiredRunRate = 0;
    } else if (remainingBalls > 0) {
      requiredRunRate = Number(((remainingRuns * 6) / remainingBalls).toFixed(2));
    }
  }

  let isCompleted = false;
  let completionReason: ComputedInningsState['completionReason'] = null;
  if (config.targetRuns !== null && config.targetRuns !== undefined && totalRuns >= config.targetRuns) {
    isCompleted = true;
    completionReason = 'TARGET_CHASED';
  } else if (totalWickets >= maxWickets) {
    isCompleted = true;
    completionReason = 'ALL_OUT';
  } else if (legalBalls >= maxLegalBalls) {
    isCompleted = true;
    completionReason = 'OVERS_COMPLETED';
  }

  return {
    totalRuns,
    totalWickets,
    legalBalls,
    oversText: formatOvers(legalBalls),
    extrasTotal,
    extrasWides,
    extrasNoBalls,
    extrasByes,
    extrasLegByes,
    extrasPenalty,
    currentRunRate,
    requiredRunRate,
    currentStrikerId,
    currentNonStrikerId,
    currentBowlerId,
    lastCompletedOverBowlerId,
    nextBallIsFreeHit,
    isCompleted,
    completionReason,
    batters,
    bowlers,
    fallOfWickets,
    deliveriesMeta,
    recentOverTokens: currentOverTokens,
  };
}
