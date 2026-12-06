import type { GameEngineState } from './engineState';
import { mergeWeek } from './mergeLiveStatus';
import type { SavedLiveGame } from './readLiveGame';
import { savedPlayLog } from './savedPlayLog';
import { simulationStateOf } from './serverGameState';
import type { BackgroundGame, TeamInfo } from './types';

/** A live game reopened where the server has it, paused until the player resumes it. */
export function reopenedGameState(
  gameId: string,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  saved: SavedLiveGame,
  backgroundGames: BackgroundGame[]
): Partial<GameEngineState> {
  const teamId = (side: 'home' | 'away') => (side === 'home' ? homeTeam.id : awayTeam.id);
  return {
    gameState: simulationStateOf(gameId, saved.gameState, saved.nextDown, teamId),
    plays: savedPlayLog(gameId, saved.plays, homeTeam, awayTeam, saved.injuries),
    backgroundGames: mergeWeek(backgroundGames, saved.week),
    fieldHighlights: [],
    aggressiveness: saved.gameState.aggressiveness ?? null,
    ceremonyPhase: 'none',
    isPlaying: true,
    isPaused: true,
    isAwaitingDecision: false,
    tacticalPrompt: null,
    playError: null,
  };
}
