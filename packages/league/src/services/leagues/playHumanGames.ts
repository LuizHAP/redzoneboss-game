import { games } from '@endzone/database/schema/games';
import { liveGames } from '@endzone/database/schema/liveGames';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, or } from 'drizzle-orm';

import type { LeagueCloseDeps } from './types';

export interface HumanGameState {
  teamId: string;
  gameId: string;
  status: string;
  live: boolean;
}

export async function readHumanGames(
  db: Database,
  input: { seasonId: string; week: number; humanTeamIds: string[] }
): Promise<HumanGameState[]> {
  if (input.humanTeamIds.length === 0) return [];
  const rows = await db
    .select({
      id: games.id,
      home: games.homeTeamId,
      away: games.awayTeamId,
      status: games.status,
      live: liveGames.gameId,
    })
    .from(games)
    .leftJoin(liveGames, eq(liveGames.gameId, games.id))
    .where(
      and(
        eq(games.seasonId, input.seasonId),
        eq(games.week, input.week),
        or(
          inArray(games.homeTeamId, input.humanTeamIds),
          inArray(games.awayTeamId, input.humanTeamIds)
        )
      )
    );
  return input.humanTeamIds.flatMap((teamId) => {
    const row = rows.find((game) => game.home === teamId || game.away === teamId);
    return row === undefined
      ? []
      : [{ teamId, gameId: row.id, status: row.status, live: row.live !== null }];
  });
}

// A human's game still being played is finished where it stands. The ones with no final score,
// before this finishes them, are the games the AI plays for their human.
export async function playHumanGames(
  db: Database,
  input: { seasonId: string; week: number; humanTeamIds: string[] },
  deps: Pick<LeagueCloseDeps, 'finishLiveGame'>
): Promise<{ unplayed: string[] }> {
  const states = await readHumanGames(db, input);
  const finished = new Set<string>();
  for (const state of states) {
    if (state.status === 'in_progress' && state.live && !finished.has(state.gameId)) {
      finished.add(state.gameId);
      await deps.finishLiveGame(state.gameId);
    }
  }
  return { unplayed: states.filter((state) => state.status !== 'completed').map((s) => s.teamId) };
}
