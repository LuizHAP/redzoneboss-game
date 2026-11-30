import type { Database } from '@endzone/database/types';
import { IDEAS_PER_WEEK } from '@endzone/shared/constants/ideas';
import { cleanIdeaText } from '@endzone/shared/utils/ideaText';

import { ideaWindowStart } from './ideaWindow';
import type { SubmitIdeaInput, SubmitIdeaResult } from './types';
import { nextIdeaSlot } from '../../domains/ideas/nextIdeaSlot/nextIdeaSlot';
import {
  countIdeasSince,
  insertIdea,
  selectIdeaDatesSince,
} from '../../repositories/ideas/ideaRows';
import { lockAccount } from '../../repositories/seasonCard/seasonCardRows';

export async function submitIdea(
  db: Database,
  input: SubmitIdeaInput,
  now: Date = new Date()
): Promise<SubmitIdeaResult> {
  const since = ideaWindowStart(now);

  // The account's row lock serialises its submits, so two requests cannot both read "2 of 3".
  return db.transaction(async (tx) => {
    await lockAccount(tx, input.userId);
    const used = await countIdeasSince(tx, input.userId, since);
    if (used >= IDEAS_PER_WEEK) {
      const dates = await selectIdeaDatesSince(tx, input.userId, since);
      return {
        status: 'refused',
        reason: 'limit_reached',
        nextSlotAt: nextIdeaSlot(dates)!,
      };
    }
    await insertIdea(tx, {
      userId: input.userId,
      title: cleanIdeaText(input.title),
      description: cleanIdeaText(input.description),
      showUsername: input.showUsername,
      createdAt: now.toISOString(),
    });
    return { status: 'stored', ideasThisWeek: used + 1 };
  });
}
