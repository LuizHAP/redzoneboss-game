import type { CeremonyPhase, CoinTossResult } from '@endzone/shared/types/ceremony';

import type { GameActionsValue } from '@game/lib/gamePlay/types';

export interface UseCoinTossCeremonyParams extends Pick<
  GameActionsValue,
  'handleCoinTossChoices' | 'proceedToKickoff' | 'proceedToGamePlay'
> {
  ceremonyPhase: CeremonyPhase;
  coinTossResult: CoinTossResult | null;
  homeTeamId: string;
  userTeamId: string | null;
  /** Starts the plays paused after the kickoff, for the guided first game. */
  holdFirstSnap: boolean;
}
