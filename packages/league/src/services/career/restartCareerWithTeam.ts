import type { Database } from '@endzone/database/types';

import { deleteCareers } from './deleteCareers';
import { startCareer } from './startCareer';
import type { ActiveCareer, DeletedCareers } from './types';

export async function restartCareerWithTeam(
  db: Database,
  userId: string,
  teamId: string
): Promise<{ deleted: DeletedCareers; career: ActiveCareer }> {
  return db.transaction(async (tx) => {
    const deleted = await deleteCareers(tx, userId);
    const career = await startCareer(tx, userId, teamId);
    return { deleted, career };
  });
}
