/**
 * Advance-week flow, started from a week number (HQ) or from the game just played.
 *
 * Orchestrates: the game's week → week/:n → simulate others →
 * finish background games → advance-week. Each step lives in its own co-located module so no
 * file exceeds its STYLE_GUIDE.md limit.
 */

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { finishBackgroundGames } from './finishBackgroundGames';
import { simulateRemainingGames } from './simulateRemainingGames';
import type { AdvanceWeekResult, AdvanceWeekStart } from './types';

import { parseWeekGamesResponse } from '@/lib/parseWeekGamesResponse';

export interface AdvanceWeekFlowParams {
  start: AdvanceWeekStart;
  /** Surfaces progress copy to the UI (drives the button label). */
  setMessage: (message: string) => void;
}

async function readGameWeek(
  apiUrl: string,
  gameId: string,
  setMessage: (message: string) => void
): Promise<number | null> {
  // The week of the game just played. The server's current week is the earliest one with a game
  // left, so it is already the next week once every game of this one is over.
  setMessage('Getting season info...');
  const gameResponse = await fetch(`${apiUrl}/games/${gameId}`);
  if (!gameResponse.ok) {
    console.error('[LiveGame] Failed to get the game just played');
    return null;
  }
  const gameData = (await gameResponse.json()) as { data: { week: number } };
  return gameData.data.week;
}

export async function runAdvanceWeekFlow({
  start,
  setMessage,
}: AdvanceWeekFlowParams): Promise<AdvanceWeekResult> {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    const gameId = 'gameId' in start ? start.gameId : undefined;

    // 1. The week to close
    const currentWeek =
      'week' in start ? start.week : await readGameWeek(apiUrl, start.gameId, setMessage);
    if (currentWeek === null) {
      return { ok: false, message: 'Could not read the week of the game.' };
    }
    console.log('[LiveGame] Current week:', currentWeek);

    // 2. Get all games for current week
    setMessage('Getting week games...');
    const weekGamesResponse = await fetch(`${apiUrl}/schedule/week/${currentWeek}`);
    if (!weekGamesResponse.ok) {
      console.error('[LiveGame] Failed to get week games');
      return { ok: false, message: 'Could not load the games of the week.' };
    }
    const weekGamesData = await weekGamesResponse.json();
    console.log('[LiveGame] Week games data:', weekGamesData);

    const weekGames = parseWeekGamesResponse(weekGamesData);
    console.log('[LiveGame] Week games:', weekGames);

    // 3. Simulate all games that are not completed (excluding the current game)
    await simulateRemainingGames({ apiUrl, gameId, weekGames, setMessage });

    // 4. Finish the games still being played in the background
    await finishBackgroundGames({ apiUrl, week: currentWeek, setMessage });

    // 5. Advance to next week
    return await advanceSeasonWeek({ apiUrl, week: currentWeek, setMessage });
  } catch (error) {
    console.error('[LiveGame] Error in post-game flow:', error);
    return { ok: false, message: error instanceof Error ? error.message : 'Error advancing week' };
  }
}
