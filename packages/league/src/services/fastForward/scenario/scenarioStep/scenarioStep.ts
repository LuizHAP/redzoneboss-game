import type { Database } from '@endzone/database/types';

import type { ScenarioRun, ScenarioStep } from './types';
import type { BackgroundGameSimulationFacade } from '../../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { fastForwardWeek } from '../../fastForwardWeek/fastForwardWeek';
import type { FastForwardStep, MarkProgress } from '../../types';
import { needMet } from '../needMet/needMet';
import {
  ATTEMPT_TIME_BUDGET_MS,
  ATTEMPTS_PER_CALL,
  MAX_ATTEMPTS_PER_GAME,
} from '../scenarioAttempts';
import { scenarioNeed } from '../scenarioNeed/scenarioNeed';
import { scenarioOutcome } from '../scenarioOutcome/scenarioOutcome';
import { readScenarioStanding } from '../scenarioStanding/readScenarioStanding';
import { steerTeamGame } from '../steerTeamGame/steerTeamGame';
import type { AttemptLimits, SteerResult } from '../steerTeamGame/types';

function markSteered(step: FastForwardStep): FastForwardStep {
  if (step.closed.kind !== 'week' || step.closed.team.kind !== 'played') return step;
  return { ...step, closed: { ...step.closed, team: { ...step.closed.team, steered: true } } };
}

/** One server call of a scenario run: the current week, with the team's game steered. */
export async function scenarioStep(
  db: Database,
  careerId: string,
  facade: BackgroundGameSimulationFacade,
  run: ScenarioRun,
  limits: Partial<AttemptLimits> = {}
): Promise<ScenarioStep> {
  const attemptLimits: AttemptLimits = {
    perCall: ATTEMPTS_PER_CALL,
    perGame: MAX_ATTEMPTS_PER_GAME,
    budgetMs: ATTEMPT_TIME_BUDGET_MS,
    ...limits,
  };
  const before = await readScenarioStanding(db, careerId);
  const need = scenarioNeed(run.scenario, before);
  const steered: { gameId?: string; result?: SteerResult } = {};

  const step = await fastForwardWeek(db, careerId, facade, {
    playTeamGame: async (game) => {
      const tried = run.steering?.gameId === game.id ? run.steering.tried : 0;
      const meets = (tx: Database, score: { home: number; away: number }) =>
        needMet(tx, need, score, game, before.teamId);
      steered.gameId = game.id;
      steered.result = await steerTeamGame(facade, game.id, meets, tried, attemptLimits);
      return steered.result.kind === 'kept' ? 'played' : 'pending';
    },
  });

  const { result } = steered;
  const progress: MarkProgress = {
    steeredGames: (run.steeredGames ?? 0) + (result?.kind === 'kept' && result.steered ? 1 : 0),
    attempts: (run.attempts ?? 0) + (result?.attempts ?? 0),
  };
  if (result?.kind === 'pending' && steered.gameId !== undefined) {
    const steering = { gameId: steered.gameId, tried: result.tried };
    return { step, progress: { ...progress, steering }, outcome: { kind: 'continue' } };
  }
  if (result?.kind === 'exhausted') {
    const reason = `o jogo do time não terminou como o cenário pedia depois de ${result.tried} tentativas`;
    return { step, progress, outcome: { kind: 'failed', reason } };
  }
  const closed = result?.kind === 'kept' && result.steered ? markSteered(step) : step;
  const after = await readScenarioStanding(db, careerId);
  return { step: closed, progress, outcome: scenarioOutcome(run.scenario, after, closed) };
}
