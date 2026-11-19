import 'server-only';

import { ApiError } from '@endzone/league/errors/apiError';
import { readyForWeekOne } from '@endzone/league/services/draft/readyForWeekOne';

import { ActionRefusal } from '../actionRefusal';

import { getDatabase } from '@game/server/db/database';

export async function draftClosedGuard(seasonId: string): Promise<void> {
  try {
    await readyForWeekOne(getDatabase(), seasonId);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 409) {
      throw new ActionRefusal('not_allowed', error.message, undefined, 'draft_open');
    }
    throw error;
  }
}
