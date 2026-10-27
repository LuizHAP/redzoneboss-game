import type { WatchedGameLine } from '@endzone/league/services/watchGame/types';

export interface RoundGameRowProps {
  game: WatchedGameLine;
  /** It scored in the last stretch of the clock. */
  justScored: boolean;
  /** Pressed to open the game: the round's clock stops first. */
  onOpen: () => void;
}
