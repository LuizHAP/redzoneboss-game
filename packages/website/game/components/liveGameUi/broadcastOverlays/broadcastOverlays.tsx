/**
 * Broadcast Overlays
 *
 * Every layer that floats above the broadcast: the pause/details modal, the
 * tactical-decision toasts, the post-game final modal, and the pre-game
 * ceremony modals. Grouped so the orchestrator composes one overlay slot.
 */

import type { CeremonyPhase, CoinTossResult, KickoffResult } from '@endzone/shared/types/ceremony';
import type {
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';

import { GameCeremonyModals } from '../gameCeremonyModals/gameCeremonyModals';
import { GameFinalModal } from '../gameFinalModal/gameFinalModal';
import { PauseModal } from '../pauseModal/pauseModal';
import { TacticalDecisionToasts } from '../tacticalDecisionToasts/tacticalDecisionToasts';

import type { TeamInfo, TacticalPrompt } from '@game/lib/gamePlay/types';

export interface BroadcastOverlaysProps {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  gameState: SimulationGameState | null;
  stadium?: { id: string; name: string; city: string } | null | undefined;

  // Pause / details modal
  showPauseModal: boolean;
  onClosePauseModal: () => void;
  onResumeFromPauseModal: () => void;
  plays: SimulationEvent[];
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  playerStats: PlayerGameStats[];
  isAwaitingDecision: boolean;
  tacticalPrompt: TacticalPrompt | null;
  currentTeam: TeamInfo | null;
  onDecision: (optionId: string) => void;
  aiDecisionMaker: boolean;
  toggleAiDecisionMaker: () => void;

  // Post-game
  showGameStatus: boolean;
  isAdvancing: boolean;
  advanceMessage: string;
  onContinueToNextWeek: () => void;
  continueLabel?: string | undefined;

  // Pre-game ceremony
  ceremonyPhase: CeremonyPhase;
  userTeamId: string | null;
  coinTossResult: CoinTossResult | null;
  kickoffResult: KickoffResult | null;
  onCoinTossChoices: React.ComponentProps<typeof GameCeremonyModals>['onCoinTossChoices'];
  onProceedToKickoff: () => void;
  onProceedToGamePlay: () => void;
}

export function BroadcastOverlays({
  homeTeam,
  awayTeam,
  gameState,
  stadium,
  showPauseModal,
  onClosePauseModal,
  onResumeFromPauseModal,
  plays,
  homeTeamStats,
  awayTeamStats,
  playerStats,
  isAwaitingDecision,
  tacticalPrompt,
  currentTeam,
  onDecision,
  aiDecisionMaker,
  toggleAiDecisionMaker,
  showGameStatus,
  isAdvancing,
  advanceMessage,
  onContinueToNextWeek,
  continueLabel,
  ceremonyPhase,
  userTeamId,
  coinTossResult,
  kickoffResult,
  onCoinTossChoices,
  onProceedToKickoff,
  onProceedToGamePlay,
}: BroadcastOverlaysProps) {
  return (
    <>
      <PauseModal
        isOpen={showPauseModal}
        onClose={onClosePauseModal}
        onResume={onResumeFromPauseModal}
        plays={plays}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        homeTeamStats={homeTeamStats}
        awayTeamStats={awayTeamStats}
        playerStats={playerStats}
        isAwaitingDecision={isAwaitingDecision}
        tacticalPrompt={tacticalPrompt}
        currentTeam={currentTeam}
        gameState={gameState}
        onDecision={onDecision}
        stadium={stadium ?? null}
        aiDecisionMaker={aiDecisionMaker}
        toggleAiDecisionMaker={toggleAiDecisionMaker}
      />

      <TacticalDecisionToasts
        isAwaitingDecision={isAwaitingDecision}
        tacticalPrompt={tacticalPrompt}
        showPauseModal={showPauseModal}
        aiDecisionMaker={aiDecisionMaker}
      />

      {showGameStatus && gameState && (
        <GameFinalModal
          gameState={gameState}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          homeTeamStats={homeTeamStats}
          awayTeamStats={awayTeamStats}
          isAdvancing={isAdvancing}
          advanceMessage={advanceMessage}
          onContinue={onContinueToNextWeek}
          continueLabel={continueLabel}
        />
      )}

      <GameCeremonyModals
        ceremonyPhase={ceremonyPhase}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        userTeamId={userTeamId}
        coinTossResult={coinTossResult}
        kickoffResult={kickoffResult}
        onCoinTossChoices={onCoinTossChoices}
        onProceedToKickoff={onProceedToKickoff}
        onProceedToGamePlay={onProceedToGamePlay}
      />
    </>
  );
}
