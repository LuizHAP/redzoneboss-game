import type { WatchGamePage } from '@game/server/data/games/types';

export interface WatchScreenProps extends WatchGamePage {
  gameId: string;
}
