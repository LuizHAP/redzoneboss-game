import {
  careerDismissals,
  careerJobOffers,
  careerSeasonGoals,
} from '@endzone/database/schema/careerJob';
import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, isNull } from 'drizzle-orm';

import { ensureSeasonGoal } from './loadJobStanding';
import { JOB_START } from '../../domains/job/jobThresholds/jobThresholds';
import { ConflictError } from '../../errors/apiError';

// Moves the career to the offered team. The career's rosters hold all 32 teams, so nothing else
// moves; the old team goes on playing as any team the player does not coach.
export async function acceptJobOffer(
  db: Database,
  careerId: string,
  offerId: string
): Promise<{ teamId: string }> {
  return db.transaction(async (tx) => {
    const [offer] = await tx
      .select({ offer: careerJobOffers, dismissalId: careerDismissals.id })
      .from(careerJobOffers)
      .innerJoin(careerDismissals, eq(careerDismissals.id, careerJobOffers.dismissalId))
      .where(
        and(
          eq(careerJobOffers.id, offerId),
          eq(careerDismissals.careerId, careerId),
          isNull(careerDismissals.resolvedAt),
          isNull(careerJobOffers.acceptedAt)
        )
      )
      .for('update')
      .limit(1);
    if (!offer) throw ConflictError('There is no open offer like that.');

    const now = new Date().toISOString();
    const teamId = offer.offer.teamId;
    await tx
      .update(careerJobOffers)
      .set({ acceptedAt: now })
      .where(eq(careerJobOffers.id, offerId));
    await tx
      .update(careerDismissals)
      .set({ resolvedAt: now })
      .where(eq(careerDismissals.id, offer.dismissalId));
    await tx.update(careers).set({ teamId }).where(eq(careers.id, careerId));

    const [season] = await tx
      .select({ id: seasons.id })
      .from(seasons)
      .where(eq(seasons.careerId, careerId))
      .orderBy(desc(seasons.year))
      .limit(1);
    if (season) {
      await ensureSeasonGoal(tx, careerId, season.id, teamId, JOB_START.NEW_TEAM);
      await tx
        .update(careerSeasonGoals)
        .set({ startTrust: JOB_START.NEW_TEAM })
        .where(
          and(
            eq(careerSeasonGoals.careerId, careerId),
            eq(careerSeasonGoals.seasonId, season.id),
            eq(careerSeasonGoals.teamId, teamId)
          )
        );
    }
    return { teamId };
  });
}
