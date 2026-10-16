const QUARTER_SECONDS = 900;
const REGULATION_QUARTERS = 4;

/** How much of the game has been played, 0 to 1: the regulation time run off, full in overtime. */
export function gameProgress(quarter: number, secondsLeft: number, isOver: boolean): number {
  if (isOver || quarter > REGULATION_QUARTERS) return 1;
  const played = (quarter - 1) * QUARTER_SECONDS + QUARTER_SECONDS - secondsLeft;
  return Math.min(1, Math.max(0, played / (REGULATION_QUARTERS * QUARTER_SECONDS)));
}
