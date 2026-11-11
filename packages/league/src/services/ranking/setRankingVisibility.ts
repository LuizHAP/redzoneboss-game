import type { Database } from '@endzone/database/types';

import { updateVisibility } from '../../repositories/ranking/rankingRows';

export async function setRankingVisibility(
  db: Database,
  userId: string,
  visible: boolean
): Promise<{ visible: boolean }> {
  await updateVisibility(db, userId, visible);
  return { visible };
}
