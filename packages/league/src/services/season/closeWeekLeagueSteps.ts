import type { Database } from '@endzone/database/types';

import { removeOtherGamesPlays } from './removeOtherGamesPlays';
import type { CloseWeekStepsResult } from './types';
import { closeWeekInjuries } from '../injury/closeWeekInjuries';

export async function closeWeekLeagueSteps(
  tx: Database,
  week: { seasonId: string; careerId: string; week: number; humanTeamIds: string[] }
): Promise<CloseWeekStepsResult> {
  await closeWeekInjuries(tx, week.careerId, week.week);
  await removeOtherGamesPlays(tx, week.careerId, week.seasonId, week.week, week.humanTeamIds);
  return { dismissal: null, pressExpired: null, blackMonday: null };
}
