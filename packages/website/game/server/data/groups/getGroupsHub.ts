import 'server-only';

import { getHub } from '@game/server/data/hub/getHub';
import type { HubRead } from '@game/server/data/hub/types';
import type { VerifiedPlayer } from '@game/server/session/types';

// The groups pages open for every account, so the career bar's snapshot is read only when there is
// a career the bar can describe.
export async function getGroupsHub(player: VerifiedPlayer): Promise<HubRead | null> {
  const { career } = player;
  if (career === null || career.dismissed === true || career.fastForwarding === true) return null;
  return getHub({ ...player, teamId: career.teamId, career });
}
