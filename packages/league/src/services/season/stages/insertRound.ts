import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { playoffWeekOf } from '@endzone/shared/utils/playoffWeeks';
import { v4 as uuidv4 } from 'uuid';

import { regularSeasonEnd } from './seasonCalendar';
import type { Pairing } from '../../../domains/playoffs/types';
import { weekDate } from '../../../domains/playoffs/weekDate/weekDate';

export async function insertRound(
  tx: Database,
  season: { id: string; totalWeeks: number },
  round: PlayoffRound,
  pairings: Pairing[]
): Promise<number> {
  const week = playoffWeekOf(season.totalWeeks, round);
  const end = await regularSeasonEnd(tx, season.id);
  const scheduledDate = weekDate(end.date, end.week, week);
  await tx.insert(games).values(
    pairings.map((pairing) => ({
      id: uuidv4(),
      seasonId: season.id,
      week,
      scheduledDate,
      playoffRound: round,
      ...pairing,
    }))
  );
  return week;
}
