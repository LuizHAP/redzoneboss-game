import type { ReplayControlsProps } from './types';

import { cn } from '@game/lib/utils';

const BUTTON =
  'inline-flex min-h-9 items-center rounded-md border px-3 text-xs font-semibold uppercase tracking-wider transition-colors';

/** Replay the last play with its players, at normal speed or in slow motion. */
export function ReplayControls({ slow, replaying, onReplay, onToggleSlow }: ReplayControlsProps) {
  return (
    <div className="flex items-center gap-2" data-testid="replay-controls">
      <button
        type="button"
        aria-pressed={slow}
        onClick={onToggleSlow}
        className={cn(
          BUTTON,
          slow
            ? 'border-primary bg-primary/15 text-broadcast-ink'
            : 'border-broadcast-line text-broadcast-dim hover:text-broadcast-ink'
        )}
      >
        Slow motion
      </button>
      <button
        type="button"
        onClick={onReplay}
        disabled={replaying}
        className={cn(BUTTON, 'border-primary bg-primary text-white disabled:opacity-60')}
      >
        ↺ Replay
      </button>
    </div>
  );
}
