import 'server-only';

import { games } from '@endzone/database/schema/games';
import { and, eq, gte } from 'drizzle-orm';

import type { PlayoffBracketRead } from './types';
import { readScheduleGames } from '../schedule/readScheduleGames';

const WILD_CARD_WEEK = 18;

export async function getPlayoffBracket(seasonId: string): Promise<PlayoffBracketRead> {
  const playoffGames = await readScheduleGames(
    and(eq(games.seasonId, seasonId), gte(games.week, WILD_CARD_WEEK))
  );
  const round = (week: number) => playoffGames.filter((game) => game.week === week);
  return {
    wildCard: round(WILD_CARD_WEEK),
    divisional: round(WILD_CARD_WEEK + 1),
    conference: round(WILD_CARD_WEEK + 2),
    superBowl: round(WILD_CARD_WEEK + 3),
  };
}
