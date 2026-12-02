import type { Database } from '@endzone/database/types';

import { removeOtherGamesPlays } from './removeOtherGamesPlays';
import type { CloseWeekStepsResult } from './types';
import { closeWeekInjuries } from '../injury/closeWeekInjuries';
import { closeCoachingWeek } from '../job/leagueCoaches/closeCoachingWeek';
import { recordWeekJob } from '../job/recordWeekJob';
import { runWeekMarket } from '../market/runWeekMarket';
import { recordWeekPress } from '../press/recordWeekPress';
import { recordWeekPoints } from '../ranking/recordWeekPoints';
import { runWeekTrades } from '../trade/runWeekTrades';

export async function closeWeekCareerSteps(
  tx: Database,
  week: { seasonId: string; careerId: string | null; week: number }
): Promise<CloseWeekStepsResult> {
  const { seasonId, careerId } = week;
  if (careerId !== null) await closeWeekInjuries(tx, careerId, week.week);
  const job = await recordWeekJob(tx, seasonId, week.week);
  const press = await recordWeekPress(tx, job);
  const blackMonday = await closeCoachingWeek(tx, seasonId, week.week, job);
  await recordWeekPoints(tx, seasonId, week.week);
  await runWeekMarket(tx, seasonId, week.week);
  await runWeekTrades(tx, seasonId, week.week);
  // Only after every game of the week is finalized: their stats come from these plays.
  if (careerId !== null) await removeOtherGamesPlays(tx, careerId, seasonId, week.week);
  return { dismissal: job.dismissal, pressExpired: press.expired, blackMonday };
}
