/**
 * Format a game-clock value (seconds remaining) as `M:SS`.
 *
 * Ported verbatim from `lib/gamePlay.tsx` so the engine no longer depends on
 * the monolith (which is deleted in Plan 04-07).
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
