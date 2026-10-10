/**
 * Step 2 of the post-game flow: simulate every other game in the week that
 * hasn't started, so the league stays in sync before the season advances.
 * Games already in progress belong to the background simulation.
 *
 * Individual simulation failures are logged and skipped — one bad game must not
 * strand the user on the final screen.
 */

import type { WeekGameSummary } from '@game/lib/parseWeekGamesResponse';

export interface SimulateRemainingGamesParams {
  apiUrl: string;
  /** The game the user just played — excluded from the simulation sweep. */
  gameId?: string | undefined;
  weekGames: WeekGameSummary[];
  setMessage: (message: string) => void;
}

export async function simulateRemainingGames({
  apiUrl,
  gameId,
  weekGames,
  setMessage,
}: SimulateRemainingGamesParams): Promise<void> {
  const gamesToSimulate = weekGames.filter(
    (game) => game.status === 'scheduled' && game.id !== gameId
  );

  console.log(
    `[LiveGame] Found ${weekGames.length} total games, ${gamesToSimulate.length} to simulate`
  );

  if (gamesToSimulate.length === 0) {
    console.log('[LiveGame] No games to simulate');
    return;
  }

  for (let i = 0; i < gamesToSimulate.length; i++) {
    const game = gamesToSimulate[i];
    if (!game) continue;
    setMessage(`Simulating remaining games (${i + 1}/${gamesToSimulate.length})...`);
    console.log(`[LiveGame] Simulating game ${game.id}...`);
    try {
      const simResponse = await fetch(`${apiUrl}/schedule/game/${game.id}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!simResponse.ok) {
        console.error(`[LiveGame] Failed to simulate game ${game.id}: ${simResponse.status}`);
      } else {
        console.log(`[LiveGame] Simulated game ${game.id} successfully`);
      }
    } catch (err) {
      console.error(`[LiveGame] Failed to simulate game ${game.id}:`, err);
    }
  }
}
