import * as React from 'react';

import type { UseCoinTossCeremonyParams } from './types';

import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { coinTossMs, drawnCoinToss } from '@game/lib/gamePlay/coinToss';

/**
 * Runs the pre-game ceremony with no click: draws the toss as the field shows the coin, asks for
 * the opening kickoff once the coin has landed and its result has been read, and starts the plays
 * as soon as the kickoff is in.
 */
export function useCoinTossCeremony({
  ceremonyPhase,
  coinTossResult,
  homeTeamId,
  userTeamId,
  handleCoinTossChoices,
  proceedToKickoff,
  proceedToGamePlay,
  holdFirstSnap,
}: UseCoinTossCeremonyParams): void {
  const still = usePrefersReducedMotion();

  React.useEffect(() => {
    if (ceremonyPhase === 'coin_toss' && coinTossResult === null) {
      handleCoinTossChoices(drawnCoinToss(homeTeamId, userTeamId));
    }
  }, [ceremonyPhase, coinTossResult, homeTeamId, userTeamId, handleCoinTossChoices]);

  React.useEffect(() => {
    if (ceremonyPhase !== 'coin_toss' || coinTossResult === null) return undefined;
    const timer = setTimeout(proceedToKickoff, coinTossMs(still));
    return () => clearTimeout(timer);
  }, [ceremonyPhase, coinTossResult, still, proceedToKickoff]);

  React.useEffect(() => {
    if (ceremonyPhase === 'kickoff_result') {
      proceedToGamePlay(holdFirstSnap ? { held: true } : undefined);
    }
  }, [ceremonyPhase, proceedToGamePlay, holdFirstSnap]);
}
