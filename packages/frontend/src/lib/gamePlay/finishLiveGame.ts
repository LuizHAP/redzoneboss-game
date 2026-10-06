import type { ServerScore } from './scoreFromServer';

/** How a live game ended, as the server played it out. */
export interface FinishedGame extends ServerScore {
  quarter: number;
  isCompleted: boolean;
}

export type FinishResult =
  | { kind: 'finished'; game: FinishedGame }
  | { kind: 'failed'; message: string };

/** Asks the server to play the rest of the live game, every play called there, in one request. */
export async function finishLiveGame(gameId: string): Promise<FinishResult> {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  try {
    const response = await fetch(`${apiUrl}/simulation/game/${gameId}/finish`, { method: 'POST' });
    const body = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      data?: { gameState?: FinishedGame };
      error?: string;
    };
    const game = body.data?.gameState;
    if (response.ok && body.success === true && game) return { kind: 'finished', game };
    return { kind: 'failed', message: body.error ?? `The server answered ${response.status}` };
  } catch (error) {
    console.error('[GamePlay] Finishing the live game failed:', error);
    return { kind: 'failed', message: 'Could not reach the server' };
  }
}
