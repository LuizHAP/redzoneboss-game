/**
 * Game Ceremony Modals
 *
 * The pre-game ceremony overlays, shown one at a time depending on
 * ceremonyPhase: the coin toss, then the opening kickoff result.
 */

import type { CeremonyPhase, CoinTossResult, KickoffResult } from '@endzone/shared/types/ceremony';

import { CoinTossModal } from '../coinTossModal/coinTossModal';
import { KickoffModal } from '../kickoffModal/kickoffModal';

import type { TeamInfo } from '@game/lib/gamePlay/types';

export interface GameCeremonyModalsProps {
  ceremonyPhase: CeremonyPhase;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  /** Null in spectator mode — the coin toss still renders. */
  userTeamId: string | null;
  coinTossResult: CoinTossResult | null;
  kickoffResult: KickoffResult | null;
  onCoinTossChoices: (choices: {
    userCall: 'heads' | 'tails' | null;
    actualResult: 'heads' | 'tails' | null;
    userWonToss: boolean;
    decision: 'receive' | 'defer';
  }) => void;
  onProceedToKickoff: () => void;
  onProceedToGamePlay: () => void;
}

export function GameCeremonyModals({
  ceremonyPhase,
  homeTeam,
  awayTeam,
  userTeamId,
  coinTossResult,
  kickoffResult,
  onCoinTossChoices,
  onProceedToKickoff,
  onProceedToGamePlay,
}: GameCeremonyModalsProps) {
  if (!homeTeam || !awayTeam) return null;

  // Coin Toss Modal - Only show when data is ready (userTeamId can be null for spectator mode)
  if (ceremonyPhase === 'coin_toss') {
    return (
      <CoinTossModal
        isOpen={true}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        userTeamId={userTeamId}
        result={coinTossResult}
        onContinue={onProceedToKickoff}
        onChoicesMade={onCoinTossChoices}
      />
    );
  }

  // Kickoff Modal - Only show when data is ready
  if (ceremonyPhase === 'kickoff_result') {
    return (
      <KickoffModal
        isOpen={true}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        result={kickoffResult}
        onContinue={onProceedToGamePlay}
      />
    );
  }

  return null;
}
