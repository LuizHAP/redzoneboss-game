/**
 * Step 1 of the post-game flow: persist the finished live game.
 *
 * Failures are logged and swallowed — the week must still advance even if the
 * save round-trip fails, matching the original inline behavior.
 */

import type { SimulationEvent, TeamSimulationStats } from '@endzone/shared/types/simulation';

export interface SaveGameResultParams {
  apiUrl: string;
  gameId: string;
  homeScore: number;
  awayScore: number;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  plays: SimulationEvent[];
}

export async function saveGameResult({
  apiUrl,
  gameId,
  homeScore,
  awayScore,
  homeTeamStats,
  awayTeamStats,
  plays,
}: SaveGameResultParams): Promise<void> {
  console.log('[LiveGame] Saving game result...');
  try {
    // ✅ FIXED: Use the new save-live-result endpoint that properly saves live game data
    console.log('[LiveGame] 💾 Saving live game result using proper endpoint...');
    await fetch(`${apiUrl}/schedule/game/${gameId}/save-live-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        homeScore,
        awayScore,
        homeTeamStats: homeTeamStats || undefined,
        awayTeamStats: awayTeamStats || undefined,
        plays: plays || [],
      }),
    });
    console.log('[LiveGame] Game result saved');
  } catch (saveErr) {
    console.error('[LiveGame] Failed to save game:', saveErr);
  }
}
