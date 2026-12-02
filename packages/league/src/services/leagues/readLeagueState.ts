import type { League } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';

import type { WaitingSeat } from '../../domains/leagues/humansWaiting/types';
import { selectLeagueById } from '../../repositories/leagues/leagueRows';
import { selectSeats } from '../../repositories/leagues/leagueSeatRows';
import {
  selectClubFinishes,
  selectLeagueWorld,
  type LeagueWorld,
} from '../../repositories/leagues/leagueWorldRows';

export interface LeagueState {
  league: League;
  world: LeagueWorld;
  season: { status: string; currentWeek: number };
  seats: (WaitingSeat & { teamId: string })[];
  finishes: Awaited<ReturnType<typeof selectClubFinishes>>;
}

export async function readLeagueState(db: Database, leagueId: string): Promise<LeagueState | null> {
  const league = await selectLeagueById(db, leagueId);
  const world = league === null ? null : await selectLeagueWorld(db, leagueId);
  if (league === null || world === null) return null;
  const [seats, finishes] = await Promise.all([
    selectSeats(db, leagueId),
    selectClubFinishes(db, world.seasonId),
  ]);
  return {
    league,
    world,
    season: { status: world.status, currentWeek: world.currentWeek },
    seats: seats.map((seat) => ({
      userId: seat.userId,
      teamId: seat.teamId,
      readyWeek: seat.readyWeek,
    })),
    finishes,
  };
}
