/** How much of the game has been played, as a thin amber bar under the caption. */
export function GameProgressBar({ progress }: { progress: number }) {
  const percent = Math.round(progress * 1000) / 10;
  return (
    <div
      role="progressbar"
      aria-label="Game played"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="mt-3 h-[3px] overflow-hidden rounded-sm bg-broadcast-line"
    >
      <div className="h-full bg-broadcast-amber" style={{ width: `${percent}%` }} />
    </div>
  );
}
