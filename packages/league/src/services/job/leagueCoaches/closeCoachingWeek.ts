import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { judgeLeagueCoaches } from './judgeLeagueCoaches';
import type { BlackMondayResult } from './types';
import { writeCoachingNews } from './writeCoachingNews';
import { offerEmployedJob } from '../employedOffer/offerEmployedJob';
import type { WeekJobResult } from '../recordWeekJob';

export async function closeCoachingWeek(
  tx: Database,
  seasonId: string,
  week: number,
  job: WeekJobResult
): Promise<BlackMondayResult | null> {
  const [season] = await tx.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season || season.careerId === null) return null;
  const closes = season.status === 'regular' && week >= season.totalWeeks;
  if (!closes && job.dismissal === null) return null;
  const [career] = await tx.select().from(careers).where(eq(careers.id, season.careerId)).limit(1);
  if (!career) return null;
  const dismissal =
    job.dismissal === null
      ? null
      : { careerId: career.id, teamId: career.teamId, reason: job.dismissal.reason };
  if (!closes) {
    await writeCoachingNews(tx, { seasonId, week, firings: [], dismissal });
    return null;
  }

  const { firings, ranks } = await judgeLeagueCoaches(tx, seasonId, week, career.teamId);
  await writeCoachingNews(tx, { seasonId, week, firings, dismissal });
  return {
    firings: firings.length,
    ownerFirings: firings.filter((firing) => firing.reason === 'owner').length,
    offer: await offerEmployedJob(tx, { careerId: career.id, seasonId, firings, ranks }),
  };
}
