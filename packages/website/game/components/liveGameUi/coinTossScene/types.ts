import type { CoinTossResult } from '@endzone/shared/types/ceremony';

import type { TeamInfo } from '@game/lib/gamePlay/types';

export interface CoinTossSceneProps {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  /** Null for the moment before the toss is drawn */
  result: CoinTossResult | null;
}

export interface CoinFaceProps {
  team: TeamInfo;
  side: 'home' | 'away';
}
