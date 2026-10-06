/**
 * Post-game advance-week flow, extracted verbatim from liveGameBroadcast.tsx.
 *
 * Orchestrates: save-live-result → the game's week → week/:n → simulate others →
 * finish background games → advance-week → dashboard. Each step lives in its own co-located module so no
 * file exceeds its STYLE_GUIDE.md limit.
 */

import type { SimulationEvent, TeamSimulationStats } from '@endzone/shared/types/simulation';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { finishBackgroundGames } from './finishBackgroundGames';
import { saveGameResult } from './saveGameResult';
import { simulateRemainingGames } from './simulateRemainingGames';

import { parseWeekGamesResponse } from '@/lib/parseWeekGamesResponse';

export interface AdvanceWeekFlowParams {
  gameId: string;
  homeScore: number;
  awayScore: number;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  plays: SimulationEvent[];
  /** Surfaces progress copy to the UI (drives the button label). */
  setMessage: (message: string) => void;
  /** Navigates back to the dashboard once the flow settles (or bails out). */
  goToDashboard: () => void;
}

export async function runAdvanceWeekFlow({
  gameId,
  homeScore,
  awayScore,
  homeTeamStats,
  awayTeamStats,
  plays,
  setMessage,
  goToDashboard,
}: AdvanceWeekFlowParams): Promise<void> {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

    // 1. Save the current game result to backend
    setMessage('Saving game result...');
    await saveGameResult({
      apiUrl,
      gameId,
      homeScore,
      awayScore,
      homeTeamStats,
      awayTeamStats,
      plays,
    });

    // 2. The week of the game just played. The server's current week is the earliest one with a
    //    game left, so it is already the next week once every game of this one is over.
    setMessage('Getting season info...');
    const gameResponse = await fetch(`${apiUrl}/games/${gameId}`);
    if (!gameResponse.ok) {
      console.error('[LiveGame] Failed to get the game just played');
      goToDashboard();
      return;
    }
    const gameData = (await gameResponse.json()) as { data: { week: number } };
    const currentWeek = gameData.data.week;
    console.log('[LiveGame] Current week:', currentWeek);

    // 3. Get all games for current week
    setMessage('Getting week games...');
    const weekGamesResponse = await fetch(`${apiUrl}/schedule/week/${currentWeek}`);
    if (!weekGamesResponse.ok) {
      console.error('[LiveGame] Failed to get week games');
      goToDashboard();
      return;
    }
    const weekGamesData = await weekGamesResponse.json();
    console.log('[LiveGame] Week games data:', weekGamesData);

    const weekGames = parseWeekGamesResponse(weekGamesData);
    console.log('[LiveGame] Week games:', weekGames);

    // 4. Simulate all games that are not completed (excluding the current game)
    await simulateRemainingGames({ apiUrl, gameId, weekGames, setMessage });

    // 5. Finish the games still being played in the background
    await finishBackgroundGames({ apiUrl, week: currentWeek, setMessage });

    // 6. Advance to next week
    await advanceSeasonWeek({ apiUrl, setMessage, goToDashboard });
  } catch (error) {
    console.error('[LiveGame] Error in post-game flow:', error);
    goToDashboard();
  }
}
