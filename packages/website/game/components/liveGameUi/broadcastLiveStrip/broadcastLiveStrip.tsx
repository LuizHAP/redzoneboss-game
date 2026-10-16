import { cn } from '@game/lib/utils';

export interface BroadcastLiveStripProps {
  isLive: boolean;
  isFinal: boolean;
  week: number;
}

/** "● LIVE · WEEK 9" over the scoreboard, the dot blinking while the game runs; FINAL at the end. */
export function BroadcastLiveStrip({ isLive, isFinal, week }: BroadcastLiveStripProps) {
  return (
    <div
      data-testid="broadcast-live-strip"
      className="flex items-center justify-end gap-2 font-display text-[13px] tracking-[0.12em] text-[#b91c1c] dark:text-[#fca5a5]"
    >
      <span
        aria-hidden="true"
        className={cn('size-2 rounded-full bg-[#ef4444]', isLive && 'animate-pulse')}
      />
      <span>{`${isFinal ? 'FINAL' : 'LIVE'} · WEEK ${week}`}</span>
    </div>
  );
}
