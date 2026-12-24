import { callGameAction } from './callGameAction';
import type { LiveStatusGame } from './mergeLiveStatus';
import type { ServerGameState, ServerNextDown } from './serverGameState';
import type { LiveInjury } from './types';
import { isWatched } from './watchedGames';

import { isDemoGame } from '@game/lib/demoGame/demoGames';
import { readDemoGame } from '@game/lib/demoGame/readDemoGame';
import { readLiveState } from '@game/server/actions/games/readLiveState';
import { readWatchState } from '@game/server/actions/watch/readWatchState';

/** A play of the game as the server saved it; `teamId` is the team that had the ball or kicked. */
export interface SavedPlay {
  quarter: number;
  time: string;
  down: number;
  distance: number;
  yardLine: number;
  playType: string;
  result: string;
  yardsGained: number;
  description: string;
  teamId: string;
  isScoring: boolean;
}

/** A live game where the server has it: its situation, its plays, the week and the next snap. */
export interface SavedLiveGame {
  gameState: ServerGameState;
  nextDown: ServerNextDown;
  plays: SavedPlay[];
  week: LiveStatusGame[];
  nextSnap: number;
  injuries?: Array<LiveInjury & { afterPlay: number }>;
}

/** Reads the live game where the server has it, or null when it can't be read. */
export async function readLiveGame(gameId: string): Promise<SavedLiveGame | null> {
  if (isDemoGame(gameId)) return readDemoGame(gameId);
  try {
    const result = await callGameAction(() =>
      isWatched(gameId) ? readWatchState({ gameId }) : readLiveState({ gameId })
    );
    return result.ok ? result.data : null;
  } catch (error) {
    console.error('[GamePlay] Could not read the live game:', error);
    return null;
  }
}
