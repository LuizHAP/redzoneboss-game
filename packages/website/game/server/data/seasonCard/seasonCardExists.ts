import 'server-only';

import { seasonCards } from '@endzone/database/schema/seasonCards';
import { isSeasonCardId } from '@endzone/shared/utils/seasonCardId';
import { eq } from 'drizzle-orm';

import { getDatabase } from '@game/server/db/database';

import { settleWithin } from '@/lib/settleWithin';

const READ_TIMEOUT_MS = 2_000;

async function readExists(cardId: string): Promise<boolean> {
  const [row] = await getDatabase()
    .select({ id: seasonCards.id })
    .from(seasonCards)
    .where(eq(seasonCards.id, cardId));
  return row !== undefined;
}

/** Null when the database did not answer in time, for the page to decide instead. */
export async function seasonCardExists(cardId: string): Promise<boolean | null> {
  if (!isSeasonCardId(cardId)) {
    return false;
  }
  return settleWithin(readExists(cardId), READ_TIMEOUT_MS);
}
