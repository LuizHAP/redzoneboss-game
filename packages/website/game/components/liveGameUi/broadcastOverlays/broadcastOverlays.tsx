/**
 * Broadcast Overlays
 *
 * Every layer that floats above the broadcast: the pause/details modal, the
 * tactical-decision toasts and the post-game final modal. Grouped so the
 * orchestrator composes one overlay slot.
 */

import type {
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';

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
    </>
  );
}
