import type { BackgroundGameWorker } from '../types';

import type { Game } from '@/db/schema/schema';

export interface WeekGamePlayer {
  prepare(game: Game): Promise<BackgroundGameWorker>;
  playSnap(worker: BackgroundGameWorker, snap: number): Promise<void>;
}
