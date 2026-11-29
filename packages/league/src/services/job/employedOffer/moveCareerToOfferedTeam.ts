import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { markMoved, readTakenOffer } from '../../../repositories/job/employedOfferRows';

export async function moveCareerToOfferedTeam(
  tx: Database,
  careerId: string,
  completedSeasonId: string
): Promise<string | null> {
  const offer = await readTakenOffer(tx, careerId, completedSeasonId);
  if (offer === null || offer.movedAt !== null) return null;
  await tx.update(careers).set({ teamId: offer.teamId }).where(eq(careers.id, careerId));
  await markMoved(tx, offer.id);
  return offer.teamId;
}
