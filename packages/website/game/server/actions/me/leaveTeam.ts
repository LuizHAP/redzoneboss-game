'use server';

import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { deleteOwnCareers } from './deleteOwnCareers';

const run = playerAction(z.undefined(), (player) => deleteOwnCareers(player, 'change_team'), {
  name: 'leaveTeam',
  allowDismissed: true,
  refreshes: false,
});

export async function leaveTeam(): Promise<ActionResult<null>> {
  return run(undefined);
}
