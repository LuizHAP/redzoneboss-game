import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import {
  careerDismissals,
  careerJobOffers,
  careerJobStandings,
  careerSeasonGoals,
} from '@endzone/database/schema/careerJob';
import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { careerPressQuestions } from '@endzone/database/schema/careerPress';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deleteJobAndPressRows(tx: Database, scope: CareerScope): Promise<void> {
  const { careerIds } = scope;
  const dismissals = tx
    .select({ id: careerDismissals.id })
    .from(careerDismissals)
    .where(inArray(careerDismissals.careerId, careerIds));
  await tx.delete(careerGamePoints).where(inArray(careerGamePoints.careerId, careerIds));
  await tx.delete(careerJobStandings).where(inArray(careerJobStandings.careerId, careerIds));
  await tx.delete(careerSeasonGoals).where(inArray(careerSeasonGoals.careerId, careerIds));
  await tx.delete(careerEmployedOffers).where(inArray(careerEmployedOffers.careerId, careerIds));
  await tx.delete(careerJobOffers).where(inArray(careerJobOffers.dismissalId, dismissals));
  await tx.delete(careerDismissals).where(inArray(careerDismissals.careerId, careerIds));
  await tx.delete(careerPressQuestions).where(inArray(careerPressQuestions.careerId, careerIds));
}
