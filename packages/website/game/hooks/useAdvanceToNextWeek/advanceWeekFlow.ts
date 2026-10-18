/**
 * Advance-week flow, started from HQ's week or from the game just played.
 *
 * Orchestrates: the week's games → simulate the others → advance the week. Each step lives in
 * its own co-located module so no file exceeds its STYLE_GUIDE.md limit.
 */

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { simulateRemainingGames } from './simulateRemainingGames';
import type { AdvanceWeekResult, AdvanceWeekStart } from './types';

import { env } from '@game/lib/env';
import { parseWeekGamesResponse, type WeekGameSummary } from '@game/lib/parseWeekGamesResponse';

export interface AdvanceWeekFlowParams {
  start: AdvanceWeekStart;
  /** Surfaces progress copy to the UI (drives the button label). */
  setMessage: (message: string) => void;
}

interface WeekToClose {
  week: number;
  games: WeekGameSummary[];
}

// The live game's page does not read on the server yet: its week and the week's games still come
// from the Express.
async function readGameWeek(
  gameId: string,
  setMessage: (message: string) => void
): Promise<WeekToClose | string> {
  // The week of the game just played. The server's current week is the earliest one with a game
  // left, so it is already the next week once every game of this one is over.
  setMessage('Getting season info...');
  const gameResponse = await fetch(`${env.apiUrl}/games/${gameId}`);
  if (!gameResponse.ok) {
    console.error('[LiveGame] Failed to get the game just played');
    return 'Could not read the week of the game.';
  }
  const { data } = (await gameResponse.json()) as { data: { week: number } };

  setMessage('Getting week games...');
  const weekGamesResponse = await fetch(`${env.apiUrl}/schedule/week/${data.week}`);
  if (!weekGamesResponse.ok) {
    console.error('[LiveGame] Failed to get week games');
    return 'Could not load the games of the week.';
  }
  return { week: data.week, games: parseWeekGamesResponse(await weekGamesResponse.json()) };
}

export async function runAdvanceWeekFlow({
  start,
  setMessage,
}: AdvanceWeekFlowParams): Promise<AdvanceWeekResult> {
  try {
    const gameId = 'gameId' in start ? start.gameId : undefined;
    const toClose = 'week' in start ? start : await readGameWeek(start.gameId, setMessage);
    if (typeof toClose === 'string') {
      return { ok: false, message: toClose };
    }

    await simulateRemainingGames({ gameId, weekGames: toClose.games, setMessage });
    return await advanceSeasonWeek({ week: toClose.week, setMessage });
  } catch (error) {
    console.error('[LiveGame] Error in post-game flow:', error);
    return { ok: false, message: error instanceof Error ? error.message : 'Error advancing week' };
  }
}
