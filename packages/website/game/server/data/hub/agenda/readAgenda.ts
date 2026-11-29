import 'server-only';

import type { Database } from '@endzone/database/types';
import { hasFinishedCareerGame } from '@endzone/league/services/career/hasFinishedCareerGame';
import type { HubSnapshot } from '@endzone/shared/types/hub';
import type { EmployedOfferView } from '@endzone/shared/types/job';

import { buildAgenda } from './buildAgenda';
import type { Agenda } from './types';
import { weekGamePlayable } from './weekGamePlayable';

// Runs on every hub read until the season's first game is finished; a result already proves one.
export async function readAgenda(
  db: Database,
  userId: string,
  snapshot: HubSnapshot,
  employedOffer: EmployedOfferView | null = null
): Promise<Agenda> {
  const firstGamePending =
    weekGamePlayable(snapshot) &&
    snapshot.results.length === 0 &&
    !(await hasFinishedCareerGame(db, userId));
  return buildAgenda({ ...snapshot, firstGamePending, employedOffer });
}
