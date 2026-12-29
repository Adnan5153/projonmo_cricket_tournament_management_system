import {
  computeBattingAverage,
  computeBowlingEconomy,
  computeNetRunRate,
  computeStrikeRate,
} from './stats-calculator';

describe('stats-calculator', () => {
  it('guards against divide-by-zero for batting avg, strike rate, and economy', () => {
    expect(computeBattingAverage(50, 0)).toBeNull();
    expect(computeBattingAverage(150, 3)).toBe(50);
    expect(computeStrikeRate(0, 0)).toBe(0);
    expect(computeStrikeRate(45, 30)).toBe(150);
    expect(computeBowlingEconomy(20, 0)).toBe(0);
    expect(computeBowlingEconomy(30, 24)).toBe(7.5);
  });

  it('uses full scheduled overs quota when a team is bowled out for NRR', () => {
    const nrr = computeNetRunRate([
      {
        runsScored: 120,
        legalBallsFaced: 120,
        allOutBatting: false,
        runsConceded: 100,
        legalBallsBowled: 90, // bowled out in 15 overs, counts as 20!
        allOutBowling: true,
        maxOversPerInnings: 20,
      },
    ]);
    // 120/20 - 100/20 = 6.0 - 5.0 = +1.000
    expect(nrr).toBe(1);
  });
});
