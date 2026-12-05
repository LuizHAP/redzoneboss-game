/**
 * Broadcast Overlays
 *
 * Every layer that floats above the broadcast: the pause/details modal, the
 * tactical-decision toasts and the post-game final modal. Grouped so the
 * orchestrator composes one overlay slot.
 */

import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type {
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';
import type { ReactNode } from 'react';

import { GameFinalModal } from '../gameFinalModal/gameFinalModal';
import { AggressivenessControl } from '../pauseModal/components/aggressivenessControl/aggressivenessControl';
import { AggressivenessNote } from '../pauseModal/components/aggressivenessNote/aggressivenessNote';
import { PauseModal } from '../pauseModal/pauseModal';
import { TacticalDecisionToasts } from '../tacticalDecisionToasts/tacticalDecisionToasts';

import type { useAggressivenessChoice } from '@game/hooks/useAggressivenessChoice/useAggressivenessChoice';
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
  aggressiveness: GameLevelsView | null;
  userSide: 'home' | 'away' | null;
  aggressivenessChoice: ReturnType<typeof useAggressivenessChoice>;

  // Post-game
  showGameStatus: boolean;
  isAdvancing: boolean;
  advanceMessage: string;
  onContinueToNextWeek: () => void;
  continueLabel?: string | undefined;
  finalActions?: ((score: { home: number; away: number }) => ReactNode) | undefined;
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
  aggressiveness,
  userSide,
  aggressivenessChoice,
  showGameStatus,
  isAdvancing,
  advanceMessage,
  onContinueToNextWeek,
  continueLabel,
  finalActions,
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
        aggressivenessSlot={
          userSide === null ? undefined : (
            <>
              <AggressivenessControl
                aggressiveness={aggressiveness}
                userSide={userSide}
                onChange={(choice) => void aggressivenessChoice.choose(choice)}
                pendingChoice={aggressivenessChoice.pending}
                error={aggressivenessChoice.error}
                canChange={aggressiveness !== null}
              />
              <AggressivenessNote startsNextPlay={aggressivenessChoice.startsNextPlay} />
            </>
          )
        }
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
          actions={finalActions?.({ home: gameState.score.home, away: gameState.score.away })}
        />
      )}
    </>
  );
}
