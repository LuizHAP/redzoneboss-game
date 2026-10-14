import type { FinishedGame } from './types';

import { env } from '@game/lib/env';

/** The box score the server stored when the game ended, or null when it has none or can't say. */
export async function loadBoxScore(gameId: string): Promise<FinishedGame['boxScore']> {
  try {
    const response = await fetch(`${env.apiUrl}/games/${gameId}/details`);
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: { boxScore?: FinishedGame['boxScore'] } };
    return body.data?.boxScore ?? null;
  } catch (error) {
    console.error('[GamePlay] Could not load the box score:', error);
    return null;
  }
}

/** A finished game's stored score, with its box score when the server has one. */
export async function loadFinishedGame(
  gameId: string,
  game: Pick<FinishedGame, 'homeScore' | 'awayScore' | 'quarter'>
): Promise<FinishedGame> {
  return {
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    quarter: game.quarter,
    boxScore: await loadBoxScore(gameId),
  };
}
