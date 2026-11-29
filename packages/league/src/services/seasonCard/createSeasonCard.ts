import type { Database } from '@endzone/database/types';

import { newSeasonCardId } from './newSeasonCardId';
import { readCareerSeasonCard, toSeasonCardRow } from './readSeasonCard';
import { readSeasonCardFacts } from './readSeasonCardFacts';
import { SEASON_CARD_DAILY_LIMIT } from './seasonCardDailyLimit';
import type { CreateSeasonCardInput, CreatedSeasonCard } from './types';
import { ApiError } from '../../errors/apiError';
import {
  countCreationsSince,
  deleteCreationsBefore,
  insertCreation,
  insertSeasonCard,
  lockAccount,
} from '../../repositories/seasonCard/seasonCardRows';
import { teamPlayedWith } from '../job/employedOffer/teamPlayedWith';

const DAY_MS = 24 * 60 * 60 * 1000;

export async function createSeasonCard(
  db: Database,
  input: CreateSeasonCardInput,
  now: Date = new Date()
): Promise<CreatedSeasonCard> {
  const existing = await readCareerSeasonCard(db, input.careerId, input.seasonId);
  if (existing) {
    return { card: existing, created: false };
  }
  const teamId = await teamPlayedWith(db, input.careerId, input.seasonId, input.teamId);
  const facts = await readSeasonCardFacts(db, { ...input, teamId }, now);
  const dayAgo = new Date(now.getTime() - DAY_MS);

  // The account's row lock serialises its creations, so a double click makes one card and two
  // requests cannot both pass the limit.
  return db.transaction(async (tx) => {
    await lockAccount(tx, input.userId);
    const made = await readCareerSeasonCard(tx, input.careerId, input.seasonId);
    if (made) {
      return { card: made, created: false };
    }
    if ((await countCreationsSince(tx, input.userId, dayAgo)) >= SEASON_CARD_DAILY_LIMIT) {
      throw new ApiError('Too many cards today. Try again tomorrow.', 429);
    }
    const row = await insertSeasonCard(tx, {
      ...facts,
      id: newSeasonCardId(),
      userId: input.userId,
      careerId: input.careerId,
      seasonId: input.seasonId,
    });
    await insertCreation(tx, input.userId, now);
    await deleteCreationsBefore(tx, input.userId, dayAgo);
    return { card: toSeasonCardRow(row), created: true };
  });
}
