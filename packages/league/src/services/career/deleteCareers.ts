import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import { deleteGames } from './careerDeletion/deleteGames';
import { deleteInjuryRows } from './careerDeletion/deleteInjuryRows';
import { deleteJobAndPressRows } from './careerDeletion/deleteJobAndPressRows';
import { deleteLiveAndPlayRows } from './careerDeletion/deleteLiveAndPlayRows';
import { deletePlayerRows } from './careerDeletion/deletePlayerRows';
import { deleteSeasonRows } from './careerDeletion/deleteSeasonRows';
import { deleteTradeAndDraftRows } from './careerDeletion/deleteTradeAndDraftRows';
import { readCareerScope } from './careerDeletion/readCareerScope';
import type { DeletedCareers } from './types';

// Every career of the user, ended ones too, and nothing selected by anything but their ids.
export async function deleteCareers(db: Database, userId: string): Promise<DeletedCareers> {
  return db.transaction(async (tx) => {
    const { scope, active } = await readCareerScope(tx, userId);
    if (scope.careerIds.length === 0) {
      return { careersDeleted: 0, active: null };
    }
    await deleteLiveAndPlayRows(tx, scope);
    await deleteJobAndPressRows(tx, scope);
    await deleteTradeAndDraftRows(tx, scope);
    await deleteSeasonRows(tx, scope);
    await deleteInjuryRows(tx, scope);
    await deleteGames(tx, scope);
    await deletePlayerRows(tx, scope);
    await tx.delete(seasons).where(inArray(seasons.careerId, scope.careerIds));
    await tx.delete(careers).where(inArray(careers.id, scope.careerIds));
    return { careersDeleted: scope.careerIds.length, active };
  });
}
