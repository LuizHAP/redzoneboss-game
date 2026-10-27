import type { WatchedGameLine, WatchedScore } from '@endzone/league/services/watchGame/types';

export interface ScoringFeedProps {
  feed: WatchedScore[];
  games: WatchedGameLine[];
}
