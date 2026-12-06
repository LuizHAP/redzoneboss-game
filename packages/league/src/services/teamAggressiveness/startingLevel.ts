import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

const NEUTRAL_OVERALL = 82;
const EXTREME_TILT = 1.75;
const OVERALL_WEIGHT = 0.25;

const BALANCED = 1;

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** A roster's starting level, 0 conservative, 1 balanced, 2 aggressive; balanced when a starter is missing. */
export function startingLevel(roster: SimulationTeamRoster | undefined): 0 | 1 | 2 {
  if (roster === undefined) return BALANCED;
  const overall = new Map(roster.players.map((player) => [player.id, player.overallRating]));
  const rating = (id: string | undefined): number | undefined =>
    id === undefined ? undefined : overall.get(id);
  const { offense, defense } = roster.starters;

  const passers = [offense.qb, offense.qb, offense.wr1, offense.wr2].map(rating);
  const runners = [offense.rb1, offense.rb1].map(rating);
  const line = [offense.lt, offense.lg, offense.c, offense.rg, offense.rt].map(rating);
  const required = [...passers, ...runners, ...line];
  if (required.some((value) => value === undefined)) return BALANCED;

  const passScore = mean(passers as number[]);
  const runScore = (2 * mean(runners as number[]) + mean(line as number[])) / 3;
  const starters = [...Object.values(offense), ...Object.values(defense)]
    .map(rating)
    .filter((value): value is number => value !== undefined);
  const overallEdge = OVERALL_WEIGHT * (mean(starters) - NEUTRAL_OVERALL);

  const score = passScore - runScore + overallEdge;
  if (score >= EXTREME_TILT) return 2;
  if (score <= -EXTREME_TILT) return 0;
  return BALANCED;
}
