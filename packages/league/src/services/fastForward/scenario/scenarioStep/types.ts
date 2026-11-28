import type {
  FastForwardScenario,
  FastForwardStep,
  MarkProgress,
  SteeringProgress,
} from '../../types';
import type { ScenarioOutcome } from '../scenarioOutcome/types';

/** What a scenario run carries from one call to the next, kept in the run's mark */
export interface ScenarioRun {
  scenario: FastForwardScenario;
  steering?: SteeringProgress;
  steeredGames?: number;
  attempts?: number;
}

export interface ScenarioStep {
  step: FastForwardStep;
  progress: MarkProgress;
  outcome: ScenarioOutcome;
}
