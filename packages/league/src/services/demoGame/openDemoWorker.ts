import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';

import { applyRosters } from '../backgroundGameSimulation/liveGameStore/liveRosters';
import { applySituation } from '../backgroundGameSimulation/liveGameStore/situation';
import type { LiveRosters, Situation } from '../backgroundGameSimulation/liveGameStore/types';
import { createSnapSink } from '../backgroundGameSimulation/snapSink/snapSink';
import type { BackgroundGameWorker } from '../backgroundGameSimulation/types';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

// The sink is never flushed: it takes the writes a snap makes and the demo drops them.
export function openDemoWorker(
  gameId: string,
  rosters: LiveRosters,
  situation: Situation
): BackgroundGameWorker {
  // The squads are shared between requests and the engine may change them.
  const own = structuredClone(rosters);
  const worker = createWorker(
    gameId,
    own.sharedHomeRoster?.teamId ?? 'team-kc',
    own.sharedAwayRoster?.teamId ?? 'team-phi',
    'demo',
    1
  );
  applyRosters(worker, own);
  worker.calibration = DEFAULT_CALIBRATION;
  // The play changes the worker's stats in place, and the caller's situation must stay as it was.
  applySituation(worker, structuredClone(situation));
  worker.regulationQuarters = 1;
  worker.sink = createSnapSink(gameId);
  return worker;
}
