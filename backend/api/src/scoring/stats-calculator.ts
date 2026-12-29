export function computeBattingAverage(runs: number, dismissals: number): number | null {
  if (dismissals <= 0) return null;
  return Number((runs / dismissals).toFixed(2));
}

export function computeStrikeRate(runs: number, ballsFaced: number): number {
  if (ballsFaced <= 0) return 0;
  return Number(((runs * 100) / ballsFaced).toFixed(2));
}

export function computeBowlingEconomy(runsConceded: number, ballsBowled: number): number {
  if (ballsBowled <= 0) return 0;
  return Number(((runsConceded * 6) / ballsBowled).toFixed(2));
}

export interface TeamMatchNrrInput {
  runsScored: number;
  legalBallsFaced: number;
  allOutBatting: boolean;
  runsConceded: number;
  legalBallsBowled: number;
  allOutBowling: boolean;
  maxOversPerInnings: number;
}

/**
 * Standard cricket Net Run Rate (NRR) helper:
 * When a side is bowled out, overs count as the full scheduled quota (`maxOversPerInnings`).
 */
export function computeNetRunRate(matches: ReadonlyArray<TeamMatchNrrInput>): number {
  let totalRunsFor = 0;
  let totalOversFor = 0;
  let totalRunsAgainst = 0;
  let totalOversAgainst = 0;

  for (const m of matches) {
    totalRunsFor += m.runsScored;
    totalOversFor += m.allOutBatting ? m.maxOversPerInnings : m.legalBallsFaced / 6;
    totalRunsAgainst += m.runsConceded;
    totalOversAgainst += m.allOutBowling ? m.maxOversPerInnings : m.legalBallsBowled / 6;
  }

  if (totalOversFor <= 0 || totalOversAgainst <= 0) {
    return 0;
  }

  const nrr = totalRunsFor / totalOversFor - totalRunsAgainst / totalOversAgainst;
  return Number(nrr.toFixed(3));
}
