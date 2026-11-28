import 'server-only';

import { readCareerSeasonCard } from '@endzone/league/services/seasonCard/readSeasonCard';

import type { OwnSeasonCard } from './types';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export async function getOwnSeasonCard(player: TeamPlayer): Promise<OwnSeasonCard | null> {
  const card = await readCareerSeasonCard(getDatabase(), player.career.id, player.career.seasonId);
  return card === null ? null : { id: card.id, year: card.year };
}
