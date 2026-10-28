import type { TeamGame, TeamInfo } from '../../types';

import type { GamePlay } from '@game/server/data/games/types';

export interface GameHistoryProps {
  team: TeamInfo;
  games: TeamGame[];
  plays: GamePlay[] | null;
  selectedGameId: string | null;
  isLoadingPlays: boolean;
  onGameSelect?: ((gameId: string | null) => void) | undefined;
}
