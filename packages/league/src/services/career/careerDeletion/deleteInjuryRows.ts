import { injuries } from '@endzone/database/schema/injuries';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deleteInjuryRows(tx: Database, scope: CareerScope): Promise<void> {
  await tx.delete(injuries).where(inArray(injuries.careerId, scope.careerIds));
}
