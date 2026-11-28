import 'server-only';

import type { Database } from '@endzone/database/types';
import {
  clearMark,
  touchMark,
} from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { readAdminCareer } from '@endzone/league/services/fastForward/listCareers/listCareers';
import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';
import { scenarioStep } from '@endzone/league/services/fastForward/scenario/scenarioStep/scenarioStep';
import type {
  FastForwardMark,
  FastForwardScenario,
  FastForwardStep,
} from '@endzone/league/services/fastForward/types';

import { AdminRefusal } from '../adminRefusal';
import { finishTeamGame } from './finishTeamGame';
import { SCENARIOS_ADMIN_ONLY } from './refuseScenarioStart';
import { sendRunEnded } from './sendRunEnded';

import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

export type ScenarioStepAnswer = FastForwardStep & { done: boolean; steeredGames?: number };

export async function runScenarioStep(
  db: Database,
  adminUserId: string,
  career: AdminCareer,
  mark: FastForwardMark,
  scenario: FastForwardScenario
): Promise<ScenarioStepAnswer> {
  const { careerId } = career;
  if (!career.ownerIsAdmin) {
    await clearMark(db, careerId, adminUserId);
    sendRunEnded(career, mark, 'failed', career.position);
    throw new AdminRefusal('not_allowed', SCENARIOS_ADMIN_ONLY);
  }

  const { step, progress, outcome } = await scenarioStep(db, careerId, liveGameFacade(), {
    ...mark,
    scenario,
  });
  if (outcome.kind === 'continue') {
    await touchMark(db, careerId, adminUserId, new Date(), progress);
    return { ...step, done: false };
  }
  if (outcome.kind === 'reached') {
    await clearMark(db, careerId, adminUserId);
    sendRunEnded(career, { ...mark, ...progress }, 'reached', step.position);
    return { ...step, done: true, steeredGames: progress.steeredGames };
  }

  // The owner finds no game left between attempts, and the career at its last closed week.
  await finishTeamGame(db, career);
  await clearMark(db, careerId, adminUserId);
  const where = (await readAdminCareer(db, careerId, new Date()))?.position ?? career.position;
  sendRunEnded(career, { ...mark, ...progress }, 'failed', where);
  const lastClosed = where.week - 1;
  const stands =
    lastClosed >= 1
      ? `A carreira ficou fechada na semana ${lastClosed}`
      : `A carreira continua na semana ${where.week}`;
  throw new AdminRefusal(
    'not_allowed',
    `O avanço parou na semana ${career.position.week}: ${outcome.reason}. ${stands} e ninguém a segura mais.`
  );
}
