import { careerJobStandings, careerSeasonGoals } from '@endzone/database/schema/careerJob';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, ne } from 'drizzle-orm';

import { readOfferOfSeason } from '../../../repositories/job/employedOfferRows';

// A taken offer moves the career when its season completes, so until the next season opens the
// career's team is not the one that played the completed season.
export async function teamPlayedWith(
  db: Database,
  careerId: string,
  seasonId: string,
  currentTeamId: string
): Promise<string> {
  const offer = await readOfferOfSeason(db, careerId, seasonId);
  if (offer?.status !== 'taken' || offer.movedAt === null) return currentTeamId;
  const [standing] = await db
    .select({ teamId: careerJobStandings.teamId })
    .from(careerJobStandings)
    .where(
      and(eq(careerJobStandings.careerId, careerId), eq(careerJobStandings.seasonId, seasonId))
    )
    .orderBy(desc(careerJobStandings.week))
    .limit(1);
  if (standing) return standing.teamId;
  const [goal] = await db
    .select({ teamId: careerSeasonGoals.teamId })
    .from(careerSeasonGoals)
    .where(
      and(
        eq(careerSeasonGoals.careerId, careerId),
        eq(careerSeasonGoals.seasonId, seasonId),
        ne(careerSeasonGoals.teamId, offer.teamId)
      )
    )
    .limit(1);
  return goal?.teamId ?? currentTeamId;
}
