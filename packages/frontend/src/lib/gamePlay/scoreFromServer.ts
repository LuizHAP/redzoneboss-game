import type { SimulationGameState } from '@endzone/shared/types/simulation';

type Score = SimulationGameState['score'];

/** A live game's score as the server sends it: the totals and each team's points per quarter. */
export interface ServerScore {
  homeScore: number;
  awayScore: number;
  homeByQuarter?: Score['homeByQuarter'];
  awayByQuarter?: Score['awayByQuarter'];
}

export function scoreFromServer(server: ServerScore): Score {
  return {
    home: server.homeScore,
    away: server.awayScore,
    homeByQuarter: server.homeByQuarter ?? [0, 0, 0, 0, 0],
    awayByQuarter: server.awayByQuarter ?? [0, 0, 0, 0, 0],
  };
}
