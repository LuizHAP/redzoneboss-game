import type { Game } from '@endzone/database/schema/schema';
import type { Calibration } from '@endzone/shared/types/calibration';

import type { BackgroundGameWorker } from '../types';
import type { WeekRosters } from '../weekRosters/types';

export interface WeekGamePlayer {
  prepare(
    game: Game,
    rosters: WeekRosters,
    calibration?: Calibration
  ): Promise<BackgroundGameWorker>;
  playSnap(worker: BackgroundGameWorker, snap: number): Promise<void>;
}
