/**
 * The broadcast's column, as the Claude Design's Live Game page lays it out: the live strip, the
 * scoreboard, the field card, the game's story, then the rest of the week and the keyboard legend.
 */

import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type { CeremonyPhase, CoinTossResult } from '@endzone/shared/types/ceremony';
import type {
  SimulationEvent,
  SimulationGameState,
  TeamSimulationStats,
} from '@endzone/shared/types/simulation';

import { BroadcastFieldCard } from '../broadcastFieldCard/broadcastFieldCard';
import { BroadcastHelpFooter } from '../broadcastHelpFooter/broadcastHelpFooter';
import { BroadcastLiveStrip } from '../broadcastLiveStrip/broadcastLiveStrip';
import { BroadcastPanels } from '../broadcastPanels/broadcastPanels';
import { BroadcastScoreboard } from '../broadcastScoreboard/broadcastScoreboard';
import { PlayErrorBanner } from '../playErrorBanner/playErrorBanner';
import { WeekScoreboard } from '../weekScoreboard/weekScoreboard';

import type { LevelNotice } from '@game/hooks/useLevelNotice/useLevelNotice';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type {
  BackgroundGame,
  PlayCaption,
  SimulationSpeed,
  TeamInfo,
} from '@game/lib/gamePlay/types';

export interface BroadcastMainProps {
  gameId: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  gameState: SimulationGameState | null;
  isPlaying: boolean;
  isPaused: boolean;
  isLoading: boolean;
  speed: SimulationSpeed;
  ceremonyPhase: CeremonyPhase;
  coinTossResult?: CoinTossResult | null;
  backgroundGames: BackgroundGame[];
  currentWeek: number;
  /** The field's replays and the caption under them, which the play-by-play lights */
  sequence: HighlightSequence;
  caption: PlayCaption | null;
  plays?: SimulationEvent[];
  homeTeamStats?: TeamSimulationStats | null;
  awayTeamStats?: TeamSimulationStats | null;
  playError?: string | null;
  aggressiveness?: GameLevelsView | null;
  levelNotice?: LevelNotice | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onSpeedChange: (speed: SimulationSpeed) => void;
  onSimulateInstantly?: () => void;
  onOpenMenu?: () => void;
  onHoldForReplay?: (ms: number) => void;
}

const NO_PLAYS: SimulationEvent[] = [];

export function BroadcastMain({
  gameId,
  homeTeam,
  awayTeam,
  gameState,
  isPlaying,
  isPaused,
  isLoading,
  speed,
  ceremonyPhase,
  coinTossResult = null,
  backgroundGames,
  currentWeek,
  sequence,
  caption,
  plays = NO_PLAYS,
  homeTeamStats = null,
  awayTeamStats = null,
  playError = null,
  aggressiveness = null,
  levelNotice = null,
  onStart,
  onPause,
  onResume,
  onSpeedChange,
  onSimulateInstantly,
  onOpenMenu,
  onHoldForReplay,
}: BroadcastMainProps) {
  const isFinal = gameState?.phase === 'game_over';
  const inCeremony = ceremonyPhase !== 'none';
  const inPlay = !isFinal && !inCeremony;
  const possession = gameState?.possession;

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 pb-12 pt-5">
      <BroadcastLiveStrip isLive={isPlaying && !isPaused} isFinal={isFinal} week={currentWeek} />
      <BroadcastScoreboard
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        homeScore={gameState?.score.home ?? 0}
        awayScore={gameState?.score.away ?? 0}
        homeTimeouts={gameState?.homeTimeouts ?? 3}
        awayTimeouts={gameState?.awayTimeouts ?? 3}
        quarter={gameState?.clock.quarter ?? 1}
        secondsLeft={gameState?.clock.timeRemaining ?? 900}
        possession={inPlay && possession ? (possession.isHome ? 'home' : 'away') : null}
        down={inPlay ? (gameState?.downAndDistance ?? null) : null}
        isFinal={isFinal}
        aggressiveness={aggressiveness}
        notice={levelNotice}
      />
      {playError !== null && <PlayErrorBanner message={playError} onRetry={onResume} />}
      <BroadcastFieldCard
        gameState={gameState}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        sequence={sequence}
        caption={caption}
        ceremonyPhase={ceremonyPhase}
        coinTossResult={coinTossResult}
        controls={{
          isPlaying,
          isPaused,
          isLoading,
          isGameOver: isFinal,
          inCeremony,
          speed,
          onStart,
          onPause,
          onResume,
          onSpeedChange,
          ...(onSimulateInstantly === undefined ? {} : { onSimulateInstantly }),
          ...(onOpenMenu === undefined ? {} : { onOpenMenu }),
          ...(onHoldForReplay === undefined ? {} : { onHoldForReplay }),
        }}
      />

      <BroadcastPanels
        plays={plays}
        gameState={gameState}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        caption={caption}
        homeTeamStats={homeTeamStats}
        awayTeamStats={awayTeamStats}
      />

      {backgroundGames.length > 0 ? (
        <WeekScoreboard
          games={backgroundGames.map((game) => ({ ...game, isUserGame: game.id === gameId }))}
          currentWeek={currentWeek}
        />
      ) : (
        <div className="py-4 text-center text-sm text-broadcast-muted">
          {isLoading ? 'Loading other games...' : 'No other games this week'}
        </div>
      )}

      <BroadcastHelpFooter />
    </main>
  );
}
