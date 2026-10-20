import type { BackgroundGameWorker } from './types';

const OVERTIME_INDEX = 4;

interface QuarterScores {
  homeByQuarter: number[];
  awayByQuarter: number[];
}

const noPoints = (): number[] => [0, 0, 0, 0, 0];

function withUnaccountedPoints(byQuarter: number[], total: number, quarter: number): number[] {
  const unaccounted = total - byQuarter.reduce((sum, points) => sum + points, 0);
  if (unaccounted === 0) return byQuarter;
  const index = Math.min(Math.max(quarter, 1), OVERTIME_INDEX + 1) - 1;
  return byQuarter.map((points, i) => (i === index ? points + unaccounted : points));
}

/**
 * Each team's points per quarter, overtime in the last slot. Points not yet credited to a
 * quarter (a kickoff run back before the next snap, a game picked up mid-way) count in the
 * quarter being played.
 */
export function quarterScores(worker: BackgroundGameWorker): QuarterScores {
  return {
    homeByQuarter: withUnaccountedPoints(
      worker.homeByQuarter ?? noPoints(),
      worker.homeScore,
      worker.quarter
    ),
    awayByQuarter: withUnaccountedPoints(
      worker.awayByQuarter ?? noPoints(),
      worker.awayScore,
      worker.quarter
    ),
  };
}

/** Credits the points scored since the last call to the quarter being played. */
export function creditQuarterPoints(worker: BackgroundGameWorker): void {
  Object.assign(worker, quarterScores(worker));
}
