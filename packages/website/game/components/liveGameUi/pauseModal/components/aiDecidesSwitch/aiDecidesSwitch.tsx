import type { AiDecidesSwitchProps } from '../../types';

import { cn } from '@game/lib/utils';

export function AiDecidesSwitch({ enabled, onToggle }: AiDecidesSwitchProps) {
  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={onToggle}
      className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-broadcast-line bg-broadcast-raised px-3.5 py-3 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold">IA decide</span>
        <span className="mt-0.5 block text-[13px] text-broadcast-muted">
          O técnico decide as 4ª descidas por você
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'relative h-6 w-[52px] shrink-0 rounded-full border',
          enabled
            ? 'border-broadcast-live bg-broadcast-live'
            : 'border-broadcast-muted bg-broadcast-line'
        )}
      >
        <span
          className={cn(
            'absolute top-1 h-4 w-4 rounded-full transition-all',
            enabled ? 'left-[32px] bg-white' : 'left-1 bg-broadcast-ink'
          )}
        />
      </span>
    </button>
  );
}
