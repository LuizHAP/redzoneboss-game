import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, or } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { gamePoints } from '../../domains/ranking/gamePoints/gamePoints';
import { insertPoints } from '../../repositories/ranking/rankingRows';
import { loadTeamRatings } from '../job/loadTeamStrength';

// Call it for the week that closes, once its games are final: the career team's game earns its
// points once, in the regular season and in the playoffs.
export async function recordWeekPoints(
  db: Database,
  seasonId: string,
  week: number
): Promise<{ points: number | null }> {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season || season.careerId === null) return { points: null };
  const [career] = await db.select().from(careers).where(eq(careers.id, season.careerId)).limit(1);
  if (!career || career.userId === null || career.status !== 'active') return { points: null };

  const [game] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        eq(games.status, 'completed'),
        or(eq(games.homeTeamId, career.teamId), eq(games.awayTeamId, career.teamId))
      )
    )
    .limit(1);
  if (!game) return { points: null };

  const home = game.homeTeamId === career.teamId;
  const ratings = await loadTeamRatings(db, seasonId);
  const earned = gamePoints({
    pointsFor: home ? game.homeScore : game.awayScore,
    pointsAgainst: home ? game.awayScore : game.homeScore,
    ownRating: ratings.get(career.teamId) ?? 0,
    opponentRating: ratings.get(home ? game.awayTeamId : game.homeTeamId) ?? 0,
    playoff: game.playoffRound !== null,
  });
  await insertPoints(db, {
    id: uuidv4(),
    careerId: career.id,
    userId: career.userId,
    seasonId,
    teamId: career.teamId,
    gameId: game.id,
    seasonWeek: week,
    playoff: game.playoffRound !== null,
    base: earned.base,
    bonus: earned.bonus,
    multiplier: earned.multiplier,
    ratingGap: Math.round(earned.ratingGap),
    points: earned.points,
    recordedAt: new Date().toISOString(),
  });
  return { points: earned.points };
}
