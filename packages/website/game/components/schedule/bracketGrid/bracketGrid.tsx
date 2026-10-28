import { bracketColumns } from './bracketColumns';
import { BracketGame } from './components/bracketGame/bracketGame';
import type { BracketGridProps } from './types';

import { cn } from '@game/lib/utils';

export function BracketGrid({ bracket, userTeamId, className }: BracketGridProps) {
  return (
    <section
      aria-label="Playoff bracket"
      data-testid="bracket-grid"
      className={cn('overflow-x-auto rounded-lg border bg-card', className)}
    >
      <div className="grid min-w-[1300px] grid-cols-7 gap-3.5 p-4">
        {bracketColumns(bracket).map((column) => (
          <div key={column.key} className="flex flex-col gap-2.5">
            <div className="border-b pb-2 text-center">
              <h3
                className={cn(
                  'font-display text-[13px] font-semibold uppercase tracking-wider',
                  column.isSuperBowl === true && 'text-amber-600 dark:text-amber-400'
                )}
              >
                {column.title}
              </h3>
              <p className="text-xs text-muted-foreground">{column.subtitle}</p>
            </div>
            <div className="flex min-h-[520px] flex-1 flex-col justify-around gap-3">
              {column.slots.map((slot, index) => (
                <BracketGame
                  key={slot.kind === 'game' ? slot.game.id : `${column.key}-${index}`}
                  slot={slot}
                  seeds={bracket.seeds}
                  {...(userTeamId !== undefined ? { userTeamId } : {})}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
