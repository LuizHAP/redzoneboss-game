import type { LiveStatusGame } from './mergeLiveStatus';
import type { ServerGameState, ServerNextDown } from './serverGameState';

import { env } from '@game/lib/env';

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
}

/** Reads the live game where the server has it, or null when it can't be read. */
export async function readLiveGame(gameId: string): Promise<SavedLiveGame | null> {
  try {
    const response = await fetch(`${env.apiUrl}/simulation/game/${gameId}/state`);
    const body = (await response.json()) as { success?: boolean; data?: SavedLiveGame };
    return response.ok && body.success === true && body.data ? body.data : null;
  } catch (error) {
    console.error('[GamePlay] Could not read the live game:', error);
    return null;
  }
}
