import { demoSituationSchema } from './demoSituationSchema';
import type { DemoSituation } from './types';
import { toSituation } from '../backgroundGameSimulation/liveGameStore/situation';
import type { BackgroundGameWorker } from '../backgroundGameSimulation/types';

// Parsed on the way out so what the browser is handed is what the next step will accept.
export function demoSituationOf(worker: BackgroundGameWorker): DemoSituation {
  return demoSituationSchema.parse(toSituation(worker));
}
