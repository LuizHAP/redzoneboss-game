import 'server-only';

import { games } from '@endzone/database/schema/games';
import { and, eq } from 'drizzle-orm';

import { readScheduleGames } from './readScheduleGames';
import type { ScheduleGame } from './types';

export async function getWeek(seasonId: string, week: number): Promise<ScheduleGame[]> {
  return readScheduleGames(and(eq(games.seasonId, seasonId), eq(games.week, week)));
}
