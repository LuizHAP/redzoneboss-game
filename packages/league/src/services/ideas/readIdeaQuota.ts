import type { Database } from '@endzone/database/types';
import { IDEAS_PER_WEEK } from '@endzone/shared/constants/ideas';
import type { IdeaQuota } from '@endzone/shared/types/ideas';

import { ideaWindowStart } from './ideaWindow';
import { nextIdeaSlot } from '../../domains/ideas/nextIdeaSlot/nextIdeaSlot';
import { selectIdeaDatesSince } from '../../repositories/ideas/ideaRows';

export async function readIdeaQuota(
  db: Database,
  userId: string,
  now: Date = new Date()
): Promise<IdeaQuota> {
  const dates = await selectIdeaDatesSince(db, userId, ideaWindowStart(now));
  return { used: dates.length, limit: IDEAS_PER_WEEK, nextSlotAt: nextIdeaSlot(dates) };
}
