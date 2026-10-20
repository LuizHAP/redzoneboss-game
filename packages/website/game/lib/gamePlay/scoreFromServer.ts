import type { SimulationGameState } from '@endzone/shared/types/simulation';

type Score = SimulationGameState['score'];
type QuarterPoints = Score['homeByQuarter'];

/** A live game's score as the server sends it: the totals and each team's points per quarter. */
export interface ServerScore {
  homeScore: number;
  awayScore: number;
  homeByQuarter?: readonly number[];
  awayByQuarter?: readonly number[];
}

// The server keeps the four quarters and overtime in a plain list.
function quarterPoints(byQuarter: readonly number[] | undefined): QuarterPoints {
  const points = (quarter: number) => byQuarter?.[quarter] ?? 0;
  return [points(0), points(1), points(2), points(3), points(4)];
}

export function scoreFromServer(server: ServerScore): Score {
  return {
    home: server.homeScore,
    away: server.awayScore,
    homeByQuarter: quarterPoints(server.homeByQuarter),
    awayByQuarter: quarterPoints(server.awayByQuarter),
  };
}
