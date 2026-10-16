/**
 * Broadcast Main
 *
 * The in-flow broadcast column: scoreboard, field/pre-game section, game
 * controls, the rest-of-week scoreboard, and the keyboard help footer.
 */

import type { CeremonyPhase } from '@endzone/shared/types/ceremony';
import type { SimulationGameState } from '@endzone/shared/types/simulation';

import { BroadcastHelpFooter } from '../broadcastHelpFooter/broadcastHelpFooter';
import { GameFieldSection } from '../gameFieldSection/gameFieldSection';
import { PlayErrorBanner } from '../playErrorBanner/playErrorBanner';
import { ScoreDisplay } from '../scoreDisplay';
import { GameControls } from '../tacticalPrompts';
import { WeekScoreboard } from '../weekScoreboard/weekScoreboard';

import { NO_HIGHLIGHTS } from '@game/lib/gamePlay/noHighlights';
import type {
  TeamInfo,
  BackgroundGame,
  FieldHighlight,
  SimulationSpeed,
} from '@game/lib/gamePlay/types';

export interface BroadcastMainProps {
  gameId: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  gameState: SimulationGameState | null;
  stadium?: { id: string; name: string; city: string } | null | undefined;
  isHomePossession: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  isLoading: boolean;
  speed: SimulationSpeed;
  ceremonyPhase: CeremonyPhase;
  showField: boolean;
  backgroundGames: BackgroundGame[];
  currentWeek: number;
  fieldHighlights?: FieldHighlight[];
  playError?: string | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onNextPlay: () => void;
  onSpeedChange: (speed: SimulationSpeed) => void;
  onSimulateInstantly: () => void;
}

export function BroadcastMain({
  gameId,
  homeTeam,
  awayTeam,
  gameState,
  stadium,
  isHomePossession,
  isPlaying,
  isPaused,
  isLoading,
  speed,
  ceremonyPhase,
  showField,
  backgroundGames,
  currentWeek,
  fieldHighlights = NO_HIGHLIGHTS,
  playError = null,
  onStart,
  onPause,
  onResume,
  onNextPlay,
  onSpeedChange,
  onSimulateInstantly,
}: BroadcastMainProps) {
  return (
    <main className="container mx-auto px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <ScoreDisplay
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        score={gameState?.score ?? null}
        clock={gameState?.clock ?? null}
        homeTimeouts={gameState?.homeTimeouts ?? 3}
        awayTimeouts={gameState?.awayTimeouts ?? 3}
        isHomePossession={isHomePossession}
        isPaused={isPaused}
      />

      <GameFieldSection
        ceremonyPhase={ceremonyPhase}
        showField={showField}
        gameState={gameState}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        stadium={stadium}
        highlights={fieldHighlights}
      />

      {playError !== null && <PlayErrorBanner message={playError} onRetry={onResume} />}

      <GameControls
        isPlaying={isPlaying}
        isPaused={isPaused}
        isLoading={isLoading}
        speed={speed}
        phase={gameState?.phase ?? 'pre_game'}
        ceremonyPhase={ceremonyPhase}
        onStart={onStart}
        onPause={onPause}
        onResume={onResume}
        onNextPlay={onNextPlay}
        onSpeedChange={onSpeedChange}
        onSimulateInstantly={onSimulateInstantly}
      />

      {/* Week Scoreboard - Full Width */}
      {backgroundGames.length > 0 ? (
        <WeekScoreboard
          games={backgroundGames.map((game) => ({
            ...game,
            isUserGame: game.id === gameId,
          }))}
          currentWeek={currentWeek}
        />
      ) : (
        <div className="text-center text-sm text-muted-foreground py-4">
          {isLoading ? 'Loading other games...' : 'No other games this week'}
        </div>
      )}

      <BroadcastHelpFooter />
    </main>
  );
}
