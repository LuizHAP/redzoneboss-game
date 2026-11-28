'use server';

import {
  clearMark,
  isMarkHeld,
  readMark,
  touchMark,
} from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { fastForwardWeek } from '@endzone/league/services/fastForward/fastForwardWeek/fastForwardWeek';
import { readAdminCareer } from '@endzone/league/services/fastForward/listCareers/listCareers';
import { targetReached } from '@endzone/league/services/fastForward/targetReached/targetReached';
import type { FastForwardStep } from '@endzone/league/services/fastForward/types';
import { z } from 'zod';

import { adminAction } from '../adminAction';
import { AdminRefusal } from '../adminRefusal';
import type { AdminActionResult } from '../types';
import { finishTeamGame } from './finishTeamGame';
import { runScenarioStep, type ScenarioStepAnswer } from './runScenarioStep';
import { sendRunEnded } from './sendRunEnded';

import { getDatabase } from '@game/server/db/database';
import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const fastForwardStepInput = z.object({ careerId: z.string().min(1) });

const run = adminAction(fastForwardStepInput, async (admin, { careerId }) => {
  const db = getDatabase();
  const mark = await readMark(db, careerId);
  const career = await readAdminCareer(db, careerId, new Date());
  if (career === null || mark?.adminUserId !== admin.userId || !isMarkHeld(mark, new Date())) {
    throw new AdminRefusal('not_allowed', 'Este avanço não está mais ativo.');
  }

  let step: FastForwardStep;
  try {
    if (mark.target.kind === 'scenario') {
      return await runScenarioStep(db, admin.userId, career, mark, mark.target.scenario);
    }
    step = await fastForwardWeek(db, careerId, liveGameFacade());
  } catch (error) {
    if (error instanceof AdminRefusal) throw error;
    // The week closes in one transaction, but the team's game is kicked off and played out before
    // it: a game the run left half-played is played out, so the owner finds none in progress.
    await finishTeamGame(db, career).catch((finishError: unknown) =>
      console.error('[fastForward] The team game stays in progress:', finishError)
    );
    await clearMark(db, careerId, admin.userId);
    const where = (await readAdminCareer(db, careerId, new Date()))?.position ?? career.position;
    sendRunEnded(career, mark, 'failed', where);
    const reason = error instanceof Error ? error.message : String(error);
    console.error('[fastForward] The week failed:', error);
    throw new AdminRefusal(
      'not_allowed',
      `A semana ${career.position.week} de ${career.position.year} falhou: ${reason}`
    );
  }

  const done = targetReached(mark.target, step.position, mark.fromYear);
  if (done) {
    await clearMark(db, careerId, admin.userId);
    sendRunEnded(career, mark, 'reached', step.position);
  } else {
    await touchMark(db, careerId, admin.userId, new Date());
  }
  return { ...step, done };
});

export async function fastForwardStep(
  input: z.input<typeof fastForwardStepInput>
): Promise<AdminActionResult<ScenarioStepAnswer>> {
  return run(input);
}
