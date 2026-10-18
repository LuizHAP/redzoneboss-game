import 'server-only';

import { createPlayoffService } from '@endzone/league/services/season/createPlayoffService';

import type { PlayoffSeedingRead } from './types';

import { getDatabase } from '@game/server/db/database';

export async function getPlayoffSeeding(seasonId: string): Promise<PlayoffSeedingRead> {
  const { afc, nfc } = await createPlayoffService(getDatabase()).calculatePlayoffSeeding(seasonId);
  return { afc: afc.seeding, nfc: nfc.seeding };
}
