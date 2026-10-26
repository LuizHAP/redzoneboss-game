import 'server-only';

import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { displayedWeek } from '@endzone/league/domains/season/displayedWeek/displayedWeek';
import { eq } from 'drizzle-orm';

import type { CurrentSeason } from './types';

import { getDatabase } from '@game/server/db/database';

// The stored current week can trail the games, so the week comes from the games' statuses.
export async function getCurrentSeason(seasonId: string): Promise<CurrentSeason | null> {
  const db = getDatabase();
  const [[season], seasonGames] = await Promise.all([
    db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1),
    db
      .select({ week: games.week, status: games.status })
      .from(games)
      .where(eq(games.seasonId, seasonId)),
  ]);
  return season === undefined
    ? null
    : { ...season, currentWeek: displayedWeek(seasonGames, season) };
}
