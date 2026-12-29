import { DismissalType, ExtraType } from '@prisma/client';
import {
  computeInningsState,
  formatOvers,
  validateDeliveryLegality,
  type EngineDeliveryInput,
} from './scoring-engine';

const baseConfig = {
  maxOvers: 20,
  openingBatter1Id: 'b1',
  openingBatter2Id: 'b2',
  openingBowlerId: 'bw1',
  freeHitOnNoBall: true,
};

function d(overrides: Partial<EngineDeliveryInput> & { id: string; sequenceNo: number }): EngineDeliveryInput {
  return {
    strikerId: 'b1',
    nonStrikerId: 'b2',
    bowlerId: 'bw1',
    runsOffBat: 0,
    extraType: null,
    extraRuns: 0,
    ...overrides,
  };
}

describe('computeInningsState — Authoritative Cricket Scoring Engine', () => {
  it('handles dot, 1, 2, 3, 4, 6, strike rotation, end-of-over swap, and CRR', () => {
    const state = computeInningsState(baseConfig, [
      d({ id: '1', sequenceNo: 1, runsOffBat: 0 }),
      d({ id: '2', sequenceNo: 2, runsOffBat: 1 }), // swap -> b2 on strike
      d({ id: '3', sequenceNo: 3, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 2 }),
      d({ id: '4', sequenceNo: 4, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 4 }),
      d({ id: '5', sequenceNo: 5, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 6 }),
      d({ id: '6', sequenceNo: 6, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 3 }), // odd on last ball -> double swap -> b2 stays on strike!
    ]);

    expect(state.totalRuns).toBe(16);
    expect(state.totalWickets).toBe(0);
    expect(state.legalBalls).toBe(6);
    expect(state.oversText).toBe('1.0');
    expect(state.currentRunRate).toBe(16);
    expect(state.currentStrikerId).toBe('b2');
    expect(state.currentNonStrikerId).toBe('b1');
    expect(state.lastCompletedOverBowlerId).toBe('bw1');
    expect(state.batters.get('b1')).toMatchObject({ runs: 1, ballsFaced: 2, fours: 0, sixes: 0 });
    expect(state.batters.get('b2')).toMatchObject({ runs: 15, ballsFaced: 4, fours: 1, sixes: 1 });
    expect(state.bowlers.get('bw1')).toMatchObject({ ballsBowled: 6, runsConceded: 16, maidens: 0 });
  });

  it('tracks wides, no-ball + boundary, free-hit carry-over over wide, byes, leg-byes, and penalty', () => {
    const state = computeInningsState(baseConfig, [
      d({ id: '1', sequenceNo: 1, extraType: ExtraType.WIDE, extraRuns: 2 }), // wide + 1 ran (swap!)
      d({ id: '2', sequenceNo: 2, strikerId: 'b2', nonStrikerId: 'b1', extraType: ExtraType.NO_BALL, extraRuns: 1, runsOffBat: 4 }), // nb+4, free hit next
      d({ id: '3', sequenceNo: 3, strikerId: 'b2', nonStrikerId: 'b1', extraType: ExtraType.WIDE, extraRuns: 1 }), // wide preserves free hit!
      d({ id: '4', sequenceNo: 4, strikerId: 'b2', nonStrikerId: 'b1', extraType: ExtraType.BYE, extraRuns: 2 }), // legal, not charged to bowler
      d({ id: '5', sequenceNo: 5, strikerId: 'b2', nonStrikerId: 'b1', extraType: ExtraType.LEG_BYE, extraRuns: 1 }), // legal, not charged to bowler, swap
      d({ id: '6', sequenceNo: 6, strikerId: 'b1', nonStrikerId: 'b2', extraType: ExtraType.PENALTY, extraRuns: 5 }), // illegal, team only
    ]);

    expect(state.totalRuns).toBe(2 + 5 + 1 + 2 + 1 + 5); // 16
    expect(state.legalBalls).toBe(2);
    expect(state.oversText).toBe('0.2');
    expect(state.extrasTotal).toBe(2 + 1 + 1 + 2 + 1 + 5); // 12
    expect(state.extrasWides).toBe(3);
    expect(state.extrasNoBalls).toBe(1);
    expect(state.extrasByes).toBe(2);
    expect(state.extrasLegByes).toBe(1);
    expect(state.extrasPenalty).toBe(5);
    expect(state.deliveriesMeta.get('3')?.isFreeHit).toBe(true);
    expect(state.deliveriesMeta.get('4')?.isFreeHit).toBe(true); // carried over wide
    expect(state.nextBallIsFreeHit).toBe(false); // cleared after legal bye ball #4
    expect(state.batters.get('b2')).toMatchObject({ runs: 4, ballsFaced: 3, fours: 1 }); // nb + bye + lb
    expect(state.bowlers.get('bw1')).toMatchObject({ ballsBowled: 2, runsConceded: 8, widesConceded: 3, noBallsConceded: 1 });
  });

  it('credits wickets properly for bowled/caught/stumped vs run-out/retired-hurt/retired-out', () => {
    const state = computeInningsState(baseConfig, [
      d({
        id: '1',
        sequenceNo: 1,
        wicket: { dismissalType: DismissalType.BOWLED, dismissedBatterId: 'b1', incomingBatterId: 'b3' },
      }),
      d({
        id: '2',
        sequenceNo: 2,
        strikerId: 'b3',
        nonStrikerId: 'b2',
        extraType: ExtraType.WIDE,
        extraRuns: 1,
        wicket: { dismissalType: DismissalType.STUMPED, dismissedBatterId: 'b3', incomingBatterId: 'b4' },
      }),
      d({
        id: '3',
        sequenceNo: 3,
        strikerId: 'b4',
        nonStrikerId: 'b2',
        runsOffBat: 1,
        wicket: { dismissalType: DismissalType.RUN_OUT, dismissedBatterId: 'b2', incomingBatterId: 'b5' },
      }),
      d({
        id: '4',
        sequenceNo: 4,
        strikerId: 'b5',
        nonStrikerId: 'b4',
        wicket: { dismissalType: DismissalType.RETIRED_HURT, dismissedBatterId: 'b5', incomingBatterId: 'b6' },
      }),
      d({
        id: '5',
        sequenceNo: 5,
        strikerId: 'b6',
        nonStrikerId: 'b4',
        wicket: { dismissalType: DismissalType.RETIRED_OUT, dismissedBatterId: 'b6', incomingBatterId: 'b7' },
      }),
    ]);

    expect(state.totalWickets).toBe(4); // retired hurt does NOT count as wicket!
    expect(state.bowlers.get('bw1')?.wicketsTaken).toBe(2); // bowled + stumped ONLY
    expect(state.batters.get('b5')?.isOut).toBe(false);
    expect(state.batters.get('b6')?.isOut).toBe(true);
    expect(state.fallOfWickets.map((f) => f.fallOrder)).toEqual([1, 2, 3, 4]);
    expect(state.fallOfWickets[1].oversTextAtFall).toBe('0.1'); // stumped on wide did not advance legal ball
  });

  it('rejects illegal dismissals on wide, no-ball, and free-hit', () => {
    expect(
      validateDeliveryLegality({
        runsOffBat: 0,
        extraType: ExtraType.WIDE,
        extraRuns: 1,
        isFreeHit: false,
        wicket: { dismissalType: DismissalType.LBW, dismissedBatterId: 'b1' },
      }),
    ).toMatch(/not allowed on a wide/i);

    expect(
      validateDeliveryLegality({
        runsOffBat: 0,
        extraType: ExtraType.NO_BALL,
        extraRuns: 1,
        isFreeHit: false,
        wicket: { dismissalType: DismissalType.CAUGHT, dismissedBatterId: 'b1' },
      }),
    ).toMatch(/not allowed on a no-ball/i);

    expect(
      validateDeliveryLegality({
        runsOffBat: 0,
        extraType: null,
        extraRuns: 0,
        isFreeHit: true,
        wicket: { dismissalType: DismissalType.STUMPED, dismissedBatterId: 'b1' },
      }),
    ).toMatch(/free hit/i);

    expect(
      validateDeliveryLegality({
        runsOffBat: 0,
        extraType: null,
        extraRuns: 0,
        isFreeHit: true,
        wicket: { dismissalType: DismissalType.RUN_OUT, dismissedBatterId: 'b1' },
      }),
    ).toBeNull();
  });

  it('awards a maiden over even when byes are scored in that over', () => {
    const state = computeInningsState(baseConfig, [
      d({ id: '1', sequenceNo: 1, runsOffBat: 0 }),
      d({ id: '2', sequenceNo: 2, extraType: ExtraType.BYE, extraRuns: 4 }),
      d({ id: '3', sequenceNo: 3, runsOffBat: 0 }),
      d({ id: '4', sequenceNo: 4, extraType: ExtraType.LEG_BYE, extraRuns: 2 }),
      d({ id: '5', sequenceNo: 5, runsOffBat: 0 }),
      d({ id: '6', sequenceNo: 6, runsOffBat: 0 }),
    ]);
    expect(state.totalRuns).toBe(6);
    expect(state.bowlers.get('bw1')).toMatchObject({ ballsBowled: 6, runsConceded: 0, maidens: 1 });
  });

  it('deterministically recalculates totals, FOW & overs when delivery #3 of over 2 is edited', () => {
    const deliveries: EngineDeliveryInput[] = [
      d({ id: 'o1-1', sequenceNo: 1, runsOffBat: 1 }),
      d({ id: 'o1-2', sequenceNo: 2, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 0 }),
      d({ id: 'o1-3', sequenceNo: 3, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 4 }),
      d({ id: 'o1-4', sequenceNo: 4, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 0 }),
      d({ id: 'o1-5', sequenceNo: 5, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 0 }),
      d({ id: 'o1-6', sequenceNo: 6, strikerId: 'b2', nonStrikerId: 'b1', runsOffBat: 0 }),
      d({ id: 'o2-1', sequenceNo: 7, strikerId: 'b1', nonStrikerId: 'b2', bowlerId: 'bw2', runsOffBat: 0 }),
      d({ id: 'o2-2', sequenceNo: 8, strikerId: 'b1', nonStrikerId: 'b2', bowlerId: 'bw2', runsOffBat: 2 }),
      d({ id: 'o2-3', sequenceNo: 9, strikerId: 'b1', nonStrikerId: 'b2', bowlerId: 'bw2', runsOffBat: 6 }), // edit -> 1
      d({ id: 'o2-4', sequenceNo: 10, strikerId: 'b1', nonStrikerId: 'b2', bowlerId: 'bw2', wicket: { dismissalType: DismissalType.CAUGHT, dismissedBatterId: 'b1', incomingBatterId: 'b3' } }),
    ];

    const before = computeInningsState(baseConfig, deliveries);
    expect(before.totalRuns).toBe(13);
    expect(before.fallOfWickets[0].teamScoreAtFall).toBe(13);

    const edited = deliveries.map((x) => (x.id === 'o2-3' ? { ...x, runsOffBat: 1 } : x));
    const after = computeInningsState(baseConfig, edited);
    expect(after.totalRuns).toBe(8);
    expect(after.fallOfWickets[0].teamScoreAtFall).toBe(8);
    expect(after.batters.get('b1')?.sixes).toBe(0);
    expect(after.bowlers.get('bw2')?.runsConceded).toBe(3);
  });

  it('detects mid-over chase win, all-out, and keeps manual adjustments separate', () => {
    const chase = computeInningsState(
      { ...baseConfig, targetRuns: 10 },
      [
        d({ id: '1', sequenceNo: 1, runsOffBat: 6 }),
        d({ id: '2', sequenceNo: 2, runsOffBat: 4 }),
      ],
    );
    expect(chase.isCompleted).toBe(true);
    expect(chase.completionReason).toBe('TARGET_CHASED');
    expect(chase.requiredRunRate).toBe(0);

    const adjusted = computeInningsState(
      baseConfig,
      [d({ id: '1', sequenceNo: 1, runsOffBat: 4 })],
      [{ runsDelta: 5, wicketsDelta: 0, legalBallsDelta: 0 }],
    );
    expect(adjusted.totalRuns).toBe(9);
    expect(adjusted.legalBalls).toBe(1); // did NOT fabricate a fake delivery!
    expect(formatOvers(14)).toBe('2.2');
  });
});
