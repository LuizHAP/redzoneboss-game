import { signInForTest } from './testSession';

import type { VerifiedPlayer } from '@game/server/session/types';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

export async function playerForTest(authUserId: string): Promise<VerifiedPlayer> {
  signInForTest(authUserId);
  const player = await verifyPlayer();
  if (player === null) {
    throw new Error(`No player ${authUserId}: call signUpForTest() first.`);
  }
  return player;
}
