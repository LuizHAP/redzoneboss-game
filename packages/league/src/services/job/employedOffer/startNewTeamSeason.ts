import type { Database } from '@endzone/database/types';

import { JOB_START } from '../../../domains/job/jobThresholds/jobThresholds';
import { readTakenOffer } from '../../../repositories/job/employedOfferRows';
import { ensureSeasonGoal } from '../loadJobStanding';

export async function startNewTeamSeason(
  tx: Database,
  careerId: string,
  completedSeasonId: string,
  nextSeasonId: string
): Promise<void> {
  const offer = await readTakenOffer(tx, careerId, completedSeasonId);
  if (offer === null || offer.movedAt === null) return;
  await ensureSeasonGoal(tx, careerId, nextSeasonId, offer.teamId, JOB_START.NEW_TEAM);
}
