import type { Database } from '@endzone/database/types';
import type { SeasonTransition } from '@endzone/shared/types/season';

import { moveCareerToOfferedTeam } from './moveCareerToOfferedTeam';
import type { EmployedOfferFacts } from '../../../domains/job/employedOffer/types';
import { expireWaiting } from '../../../repositories/job/employedOfferRows';

export async function completeEmployedOffer(
  tx: Database,
  season: { id: string; careerId: string | null },
  transition: SeasonTransition
): Promise<EmployedOfferFacts | null> {
  if (transition !== 'season_completed' || season.careerId === null) return null;
  await moveCareerToOfferedTeam(tx, season.careerId, season.id);
  const expired = await expireWaiting(tx, season.careerId, season.id);
  return expired === null
    ? null
    : { rankGap: expired.ownStrengthRank - expired.strengthRank, jobScore: expired.jobScore };
}
