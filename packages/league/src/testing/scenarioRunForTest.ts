import type { Database } from '@endzone/database/types';

import { DrizzlePlayerRepository } from '../repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '../services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../services/backgroundGameSimulation/playExecutionService';
import type { ScenarioOutcome } from '../services/fastForward/scenario/scenarioOutcome/types';
import { scenarioStep } from '../services/fastForward/scenario/scenarioStep/scenarioStep';
import type {
  ScenarioRun,
  ScenarioStep,
} from '../services/fastForward/scenario/scenarioStep/types';
import type { AttemptLimits } from '../services/fastForward/scenario/steerTeamGame/types';
import type { FastForwardScenario } from '../services/fastForward/types';

const MAX_STEPS = 600;

export interface ScenarioRunResult {
  steps: ScenarioStep[];
  outcome: ScenarioOutcome;
  steeredGames: number;
  attempts: number;
}

// The admin action's loop without the website: the run's progress kept from one call to the next.
export async function scenarioRunForTest(
  db: Database,
  careerId: string,
  scenario: FastForwardScenario,
  limits: Partial<AttemptLimits> = {}
): Promise<ScenarioRunResult> {
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  let run: ScenarioRun = { scenario };
  const steps: ScenarioStep[] = [];
  for (let n = 0; n < MAX_STEPS; n++) {
    const one = await scenarioStep(db, careerId, facade, run, limits);
    steps.push(one);
    run = { scenario, ...one.progress };
    const { closed, ms } = one.step;
    if (closed.kind === 'offseason') throw new Error('The scenario run went past its season');
    const where = `week ${closed.week} ${closed.kind}`;
    console.info(`[scenario] ${where}: ${ms} ms, ${one.progress.attempts} attempts so far`);
    if (one.outcome.kind !== 'continue') {
      const slowest = Math.max(...steps.map((s) => s.step.ms));
      console.info(
        `[scenario] ${one.outcome.kind} in ${steps.length} calls, slowest ${slowest} ms, ` +
          `${one.progress.attempts} attempts, ${one.progress.steeredGames} steered games`
      );
      return { steps, outcome: one.outcome, ...one.progress };
    }
  }
  throw new Error(`The scenario run did not end in ${MAX_STEPS} calls`);
}
