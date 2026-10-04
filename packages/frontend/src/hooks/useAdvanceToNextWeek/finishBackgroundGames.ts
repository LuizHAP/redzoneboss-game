/**
 * Plays the week's background games to their end before the season advances:
 * advance-week refuses (409) while any of them is still being played.
 *
 * A failure is logged and left to advance-week to report.
 */

export interface FinishBackgroundGamesParams {
  apiUrl: string;
  week: number;
  setMessage: (message: string) => void;
}

export async function finishBackgroundGames({
  apiUrl,
  week,
  setMessage,
}: FinishBackgroundGamesParams): Promise<void> {
  setMessage('Finishing the other games...');
  try {
    const response = await fetch(
      `${apiUrl}/schedule/week/${week}/accelerate-background-simulation`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }
    );
    if (!response.ok) {
      console.error(`[LiveGame] Failed to finish background games: ${response.status}`);
    }
  } catch (err) {
    console.error('[LiveGame] Failed to finish background games:', err);
  }
}
