'use server';

import { clearMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { readAdminCareer } from '@endzone/league/services/fastForward/listCareers/listCareers';
import type { CareerPosition } from '@endzone/league/services/fastForward/types';
import { z } from 'zod';

import { adminAction } from '../adminAction';
import { AdminRefusal } from '../adminRefusal';
import type { AdminActionResult } from '../types';
import { finishTeamGame } from './finishTeamGame';
import { sendRunEnded } from './sendRunEnded';

import { getDatabase } from '@game/server/db/database';

const cancelFastForwardInput = z.object({ careerId: z.string().min(1) });

const run = adminAction(cancelFastForwardInput, async (admin, { careerId }) => {
  const db = getDatabase();
  const career = await readAdminCareer(db, careerId, new Date());
  if (career === null) {
    throw new AdminRefusal('not_allowed', 'Carreira não encontrada.');
  }
  const cleared = await clearMark(db, careerId, admin.userId);
  // A scenario run can stop between the attempts of a game, which would leave it in progress.
  if (cleared?.steering !== undefined) await finishTeamGame(db, career);
  if (cleared !== null) {
    sendRunEnded(career, cleared, 'cancelled', career.position);
  }
  return career.position;
});

export async function cancelFastForward(
  input: z.input<typeof cancelFastForwardInput>
): Promise<AdminActionResult<CareerPosition>> {
  return run(input);
}
