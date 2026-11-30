import 'server-only';

import { previewInvite } from '@endzone/league/services/groups/previewInvite';
import { normalizeGroupCode } from '@endzone/shared/utils/groupCode';

import type { InviteView } from './types';

import { gamePaths } from '@game/navigation/gamePaths';
import { getDatabase } from '@game/server/db/database';
import { mayPlay } from '@game/server/session/mayPlay';
import type { VerifiedPlayer } from '@game/server/session/types';

// A visitor's view is built from the address alone: no read of any group, so the page tells a real
// code from a made-up one to nobody who is not signed in.
export async function getInviteLanding(
  player: VerifiedPlayer | null,
  rawCode: string
): Promise<InviteView> {
  const code = normalizeGroupCode(rawCode);
  const joinPath = gamePaths.groupsJoin(code ?? undefined);
  if (player === null) return { kind: 'visitor', joinPath };
  if (!(await mayPlay(player))) return { kind: 'closed' };
  if (!player.usernameChosen) return { kind: 'username_not_chosen', joinPath };

  const result = await previewInvite(getDatabase(), { userId: player.userId, code: rawCode });
  if (result.status === 'locked') return { kind: 'locked', minutes: result.minutes };
  if (result.status === 'refused') return { kind: 'wrong_code' };
  if (result.status === 'already_member') {
    return { kind: 'already_member', groupId: result.groupId };
  }
  return { kind: 'ready', code: code ?? '', username: player.username, preview: result.preview };
}
