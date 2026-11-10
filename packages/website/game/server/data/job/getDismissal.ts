import 'server-only';

import { loadDismissal } from '@endzone/league/services/job/loadDismissal';
import type { DismissalView } from '@endzone/shared/types/job';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export async function getDismissal(player: TeamPlayer): Promise<DismissalView | null> {
  return loadDismissal(getDatabase(), player.career.id);
}
