import type { Season } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { SeasonTransition } from '@endzone/shared/types/season';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import { closePlayoffRound } from './closePlayoffRound';
import { startPlayoffs } from './startPlayoffs';

// What closing a week does to the season beyond moving its week on.
export async function advanceSeasonStage(
  tx: Database,
  season: Season,
  closedWeek: number
): Promise<SeasonTransition> {
  if (season.status === 'regular' && closedWeek >= season.totalWeeks) {
    return (await startPlayoffs(tx, season.id)) ? 'playoffs_started' : null;
  }
  const round = roundOfWeek(season.totalWeeks, closedWeek);
  if (season.status === 'playoffs' && round !== null) {
    return closePlayoffRound(tx, season, round);
  }
  return null;
}
