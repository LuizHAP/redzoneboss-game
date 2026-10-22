import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, ne, or } from 'drizzle-orm';

import type { TeamPlayer } from '@game/server/session/types';

// In the player's career: the team's week 1 game, a week 1 game the team does not play, and the
// team's week 2 game.
export async function teamGameForTest(
  db: Database,
  player: Pick<TeamPlayer, 'teamId' | 'career'>
): Promise<{ gameId: string; otherGameId: string; laterGameId: string }> {
  const { teamId } = player;
  const inCareer = eq(games.seasonId, player.career.seasonId);
  const playsIn = or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId));
  const [own] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(inCareer, eq(games.week, 1), playsIn))
    .limit(1);
  const [other] = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(inCareer, eq(games.week, 1), ne(games.homeTeamId, teamId), ne(games.awayTeamId, teamId))
    )
    .limit(1);
  const [later] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(inCareer, eq(games.week, 2), playsIn))
    .limit(1);
  if (own === undefined || other === undefined || later === undefined) {
    throw new Error('The career has no week 1 and 2 games for the team.');
  }
  return { gameId: own.id, otherGameId: other.id, laterGameId: later.id };
}
