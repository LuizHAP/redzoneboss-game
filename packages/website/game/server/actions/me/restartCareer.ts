'use server';

import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { deleteOwnCareers } from './deleteOwnCareers';

const run = playerAction(z.undefined(), (player) => deleteOwnCareers(player, 'restart'), {
  name: 'restartCareer',
  allowDismissed: true,
  refreshes: false,
});

export async function restartCareer(): Promise<ActionResult<null>> {
  return run(undefined);
}
