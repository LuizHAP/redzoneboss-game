import 'server-only';

import { games, type Game } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { and, eq, or } from 'drizzle-orm';

import { ActionRefusal } from '../actionRefusal';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer, VerifiedPlayer } from '@game/server/session/types';

function won(game: Game, teamId: string): boolean {
  const [own, other] =
    game.homeTeamId === teamId
      ? [game.homeScore, game.awayScore]
      : [game.awayScore, game.homeScore];
  return own > other;
}

/**
 * A player may watch the playoff round being played in their career when their team has no game
 * of it left: out of the playoffs, knocked out, or resting on its bye.
 */
export async function watchGuard(player: VerifiedPlayer, week: number): Promise<TeamPlayer> {
  const { career, teamId } = player;
  if (career === null || teamId === null) {
    throw new ActionRefusal('not_allowed', 'Choose a team first');
  }
  const db = getDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  if (season?.status !== 'playoffs' || season.currentWeek !== week) {
    throw new ActionRefusal('not_allowed', 'There is no playoff round to watch');
  }
  const [own] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, career.seasonId),
        eq(games.week, week),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .limit(1);
  // The card's rule: a team still playing, or through to the next round, has its own games.
  if (own !== undefined && (own.status !== 'completed' || won(own, teamId))) {
    throw new ActionRefusal('not_allowed', 'Your team plays this round');
  }
  return { ...player, teamId, career };
}
