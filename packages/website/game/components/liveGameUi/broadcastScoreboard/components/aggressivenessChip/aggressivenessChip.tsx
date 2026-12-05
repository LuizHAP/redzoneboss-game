import type { AggressivenessLevel } from '@endzone/league/services/teamAggressiveness/types';
import { Lock } from 'lucide-react';

import type { Side } from '../../types';

import { LEVEL_LABELS } from '@game/lib/aggressiveness/levelLabels';
import { cn } from '@game/lib/utils';

const LIT: Record<AggressivenessLevel, number> = { conservative: 1, balanced: 2, aggressive: 3 };

interface AggressivenessChipProps {
  side: Side;
  level: AggressivenessLevel;
  fixed: boolean;
}

export function AggressivenessChip({ side, level, fixed }: AggressivenessChipProps) {
  return (
    <span
      data-testid={`aggressiveness-chip-${side}`}
      data-level={level}
      data-fixed={fixed}
      className="inline-flex items-center gap-1.5 rounded-full border border-broadcast-line px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-broadcast-muted"
    >
      <span aria-hidden className="flex items-end gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            data-testid="aggressiveness-bar"
            data-lit={bar <= LIT[level]}
            className={cn(
              'w-1 rounded-sm',
              bar === 1 ? 'h-1.5' : bar === 2 ? 'h-2' : 'h-2.5',
              bar <= LIT[level] ? 'bg-broadcast-live' : 'bg-broadcast-line'
            )}
          />
        ))}
      </span>
      {LEVEL_LABELS[level]}
      {fixed && (
        <span
          data-testid="aggressiveness-lock"
          className="inline-flex items-center gap-0.5 text-broadcast-amber"
        >
          <Lock aria-hidden className="size-3" />
          fixo
        </span>
      )}
    </span>
  );
}
