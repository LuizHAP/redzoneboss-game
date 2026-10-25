'use server';

import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';

// The email sign-in happens in the browser; this counts it from the server, where ad blockers
// cannot drop it. A provider's sign-in is counted by its callback.
const run = playerAction(
  z.undefined(),
  async (player) => {
    captureServerEvent(player, 'game_login', { method: 'email' });
    return null;
  },
  { name: 'recordSignIn', refreshes: false }
);

export async function recordSignIn(): Promise<ActionResult<null>> {
  return run(undefined);
}
