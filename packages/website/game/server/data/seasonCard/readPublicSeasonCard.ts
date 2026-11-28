import 'server-only';

import { readSeasonCard } from '@endzone/league/services/seasonCard/readSeasonCard';
import { isSeasonCardId } from '@endzone/shared/utils/seasonCardId';
import { cache } from 'react';

import type { PublicSeasonCard } from './types';

import { getDatabase } from '@game/server/db/database';

// One read per request: the page's metadata and its body both ask for the card.
export const readPublicSeasonCard = cache(async function readPublicSeasonCard(
  cardId: string
): Promise<PublicSeasonCard | null> {
  if (!isSeasonCardId(cardId)) {
    return null;
  }
  const card = await readSeasonCard(getDatabase(), cardId);
  if (card === null) {
    return null;
  }
  const { id, userId, careerId: _career, seasonId: _season, createdAt: _at, ...facts } = card;
  return { id, ownerId: userId, facts };
});
