import { demoSituationOf } from './demoSituationOf';
import type { DemoSituation } from './types';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

export function initialDemoSituation(gameId: string): DemoSituation {
  return demoSituationOf(createWorker(gameId, 'team-kc', 'team-phi', 'demo', 1));
}
