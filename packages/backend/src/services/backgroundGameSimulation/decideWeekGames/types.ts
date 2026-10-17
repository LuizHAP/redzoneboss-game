import type { Game } from '@endzone/database/schema/schema';

import type { BackgroundGameWorker } from '../types';

export interface WeekGamePlayer {
  prepare(game: Game): Promise<BackgroundGameWorker>;
  playSnap(worker: BackgroundGameWorker, snap: number): Promise<void>;
}
