import type { Database } from '@endzone/database/types';

import { deleteCareerScope } from './careerDeletion/deleteCareerScope';
import { readCareerScope } from './careerDeletion/readCareerScope';
import type { DeletedCareers } from './types';

// Every career of the user, ended ones too, and nothing selected by anything but their ids.
export async function deleteCareers(db: Database, userId: string): Promise<DeletedCareers> {
  return db.transaction(async (tx) => {
    const { scope, active } = await readCareerScope(tx, userId);
    if (scope.careerIds.length === 0) {
      return { careersDeleted: 0, active: null };
    }
    await deleteCareerScope(tx, scope);
    return { careersDeleted: scope.careerIds.length, active };
  });
}
