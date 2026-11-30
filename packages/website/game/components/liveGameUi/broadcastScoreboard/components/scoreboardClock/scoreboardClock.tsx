import type { ScoreboardClockProps } from '../../types';

import { clockText } from '@game/lib/gamePlay/clockText';
import { downLabel } from '@game/lib/gamePlay/downLabel';
import { GUIDED_GAME_TARGET } from '@game/lib/guidedGame/guidedGameSteps';
import { cn } from '@game/lib/utils';

const REGULATION_QUARTERS = 4;

/** The middle of the scoreboard: the quarter, the clock, the down and distance; FINAL at the end. */
export function ScoreboardClock({ quarter, secondsLeft, down, isFinal }: ScoreboardClockProps) {
  const period = isFinal ? 'FINAL' : quarter > REGULATION_QUARTERS ? 'OT' : `Q${quarter}`;
  const chip = isFinal
    ? 'FINAL'
    : down
      ? downLabel(down.down, down.distance, down.firstDownMarker)
      : null;

  return (
    <div
      data-testid="scoreboard-clock"
      className="flex min-w-24 flex-col items-center justify-center gap-0.5 bg-broadcast-surface px-3 py-2 min-[560px]:min-w-[118px] min-[560px]:px-[18px]"
    >
      <div className="font-display text-[13px] tracking-[0.12em] text-broadcast-muted">
        {period}
      </div>
      <div className="font-display text-[28px] font-semibold leading-none tabular-nums text-broadcast-ink">
        {clockText(secondsLeft)}
      </div>
      {chip !== null && (
        <div
          data-testid="down-chip"
          {...{ [GUIDED_GAME_TARGET]: 'fourth_down' }}
          className={cn(
            'whitespace-nowrap rounded px-2 py-px font-display text-[13px] tracking-[0.08em]',
            isFinal ? 'bg-broadcast-amber text-[#0f0505]' : 'bg-broadcast-raised text-broadcast-ink'
          )}
        >
          {chip}
        </div>
      )}
    </div>
  );
}
