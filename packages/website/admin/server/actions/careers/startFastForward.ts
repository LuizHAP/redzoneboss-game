'use server';

import {
  isMarkHeld,
  readMark,
  takeMark,
} from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { teamGameOfWeek } from '@endzone/league/services/fastForward/fastForwardWeek/careerPosition';
import { readAdminCareer } from '@endzone/league/services/fastForward/listCareers/listCareers';
import { targetRefusal } from '@endzone/league/services/fastForward/targetReached/targetReached';
import type { CareerPosition } from '@endzone/league/services/fastForward/types';
import { z } from 'zod';

import { adminAction } from '../adminAction';
import { AdminRefusal } from '../adminRefusal';
import type { AdminActionResult } from '../types';
import { fastForwardTargetSchema } from './fastForwardTargetSchema';
import { finishTeamGame } from './finishTeamGame';
import { refuseScenarioStart } from './refuseScenarioStart';
import { sendRunEnded } from './sendRunEnded';

import { getDatabase } from '@game/server/db/database';

const startFastForwardInput = z.object({
  careerId: z.string().min(1),
  target: fastForwardTargetSchema,
  confirmOwner: z.string().optional(),
});

const run = adminAction(
  startFastForwardInput,
  async (admin, { careerId, target, confirmOwner }) => {
    const db = getDatabase();
    const now = new Date();
    const career = await readAdminCareer(db, careerId, now);
    if (career === null) {
      throw new AdminRefusal('not_allowed', 'Carreira não encontrada.');
    }
    if (target.kind === 'scenario') await refuseScenarioStart(db, career, target.scenario);
    const refusal = targetRefusal(target, career.position);
    if (refusal !== null) {
      throw new AdminRefusal('invalid_input', refusal);
    }
    if (!career.ownerIsAdmin && confirmOwner?.trim() !== career.ownerUsername) {
      throw new AdminRefusal(
        'confirm_owner',
        `Esta carreira é de ${career.ownerUsername}, que não é admin. Digite o nome de usuário para confirmar.`
      );
    }
    const { seasonId, week } = career.position;
    const lapsed = await readMark(db, careerId);
    // A scenario run closed between the calls of a week leaves the game in progress.
    if (lapsed?.steering !== undefined && !isMarkHeld(lapsed, now)) {
      await finishTeamGame(db, career);
    }
    const game = await teamGameOfWeek(db, seasonId, career.teamId, week);
    if (game?.status === 'in_progress') {
      throw new AdminRefusal(
        'not_allowed',
        `O jogo da semana ${week} está em andamento. Espere o dono terminar.`
      );
    }
    const taken = await takeMark(
      db,
      careerId,
      {
        adminUserId: admin.userId,
        target,
        fromYear: career.position.year,
        fromWeek: week,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );
    if (!taken.taken) {
      throw new AdminRefusal('not_allowed', 'Esta carreira já está sendo avançada.');
    }
    if (taken.replaced !== null) {
      sendRunEnded(career, taken.replaced, 'abandoned', career.position);
    }
    return career.position;
  }
);

export async function startFastForward(
  input: z.input<typeof startFastForwardInput>
): Promise<AdminActionResult<CareerPosition>> {
  return run(input);
}
