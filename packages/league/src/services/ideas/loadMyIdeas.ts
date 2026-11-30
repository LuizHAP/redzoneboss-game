import type { Database } from '@endzone/database/types';
import type { IdeaQuota, MyIdea } from '@endzone/shared/types/ideas';

import { readIdeaQuota } from './readIdeaQuota';
import { selectOwnIdeas } from '../../repositories/ideas/ownIdeaRows';

export async function loadMyIdeas(
  db: Database,
  userId: string,
  now: Date = new Date()
): Promise<{ ideas: MyIdea[]; quota: IdeaQuota }> {
  const [ideas, quota] = await Promise.all([
    selectOwnIdeas(db, userId),
    readIdeaQuota(db, userId, now),
  ]);
  return { ideas, quota };
}
