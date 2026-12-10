import { signInForTest } from './testSession';

import type { VerifiedPlayer } from '@game/server/session/types';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

export async function playerForTest(authUserId: string): Promise<VerifiedPlayer> {
  signInForTest(authUserId);
  // The first read counts a new account and answers the moment of the request; the second answers
  // the stored date, which is what every later request in the test sees.
  await verifyPlayer();
  const player = await verifyPlayer();
  if (player === null) {
    throw new Error(`No player ${authUserId}: call signUpForTest() first.`);
  }
  return player;
}
