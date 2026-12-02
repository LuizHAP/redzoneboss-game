import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import { deleteGames } from './deleteGames';
import { deleteInjuryRows } from './deleteInjuryRows';
import { deleteJobAndPressRows } from './deleteJobAndPressRows';
import { deleteLiveAndPlayRows } from './deleteLiveAndPlayRows';
import { deletePlayerRows } from './deletePlayerRows';
import { deleteSeasonRows } from './deleteSeasonRows';
import { deleteTradeAndDraftRows } from './deleteTradeAndDraftRows';
import type { CareerScope } from './types';

export async function deleteCareerScope(tx: Database, scope: CareerScope): Promise<void> {
  await deleteLiveAndPlayRows(tx, scope);
  await deleteJobAndPressRows(tx, scope);
  await deleteTradeAndDraftRows(tx, scope);
  await deleteSeasonRows(tx, scope);
  await deleteInjuryRows(tx, scope);
  await deleteGames(tx, scope);
  await deletePlayerRows(tx, scope);
  await tx.delete(seasons).where(inArray(seasons.careerId, scope.careerIds));
  await tx.delete(careers).where(inArray(careers.id, scope.careerIds));
}
