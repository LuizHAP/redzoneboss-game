import type { FinishedGame } from './types';

import { env } from '@game/lib/env';

/** A finished game's stored score, with its box score when the server has one. */
export async function loadFinishedGame(
  gameId: string,
  game: Pick<FinishedGame, 'homeScore' | 'awayScore' | 'quarter'>
): Promise<FinishedGame> {
  const finished: FinishedGame = {
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    quarter: game.quarter,
    boxScore: null,
  };
  try {
    const response = await fetch(`${env.apiUrl}/games/${gameId}/details`);
    if (!response.ok) return finished;
    const body = (await response.json()) as { data?: { boxScore?: FinishedGame['boxScore'] } };
    return { ...finished, boxScore: body.data?.boxScore ?? null };
  } catch (error) {
    console.error('[GamePlay] Could not load the box score:', error);
    return finished;
  }
}
