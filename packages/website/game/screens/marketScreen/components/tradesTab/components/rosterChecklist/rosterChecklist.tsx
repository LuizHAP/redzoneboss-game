import type { RosterChecklistProps } from './types';

import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';

const TRADABLE = ['active', 'practice_squad'];

export function RosterChecklist({
  title,
  tone,
  players,
  selected,
  onToggle,
  idPrefix,
}: RosterChecklistProps) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0 md:border-r">
      <legend
        className={cn(
          'block w-full px-4 pb-2 pt-3 text-xs font-bold uppercase tracking-wider',
          tone === 'give' ? 'text-red-700 dark:text-red-400' : 'text-green-700 dark:text-green-400'
        )}
      >
        {title}
      </legend>
      <div className="max-h-[470px] overflow-y-auto">
        {players
          .filter((player) => TRADABLE.includes(player.status))
          .map((player) => {
            const id = `${idPrefix}-${player.playerId}`;
            const checked = selected.includes(player.playerId);
            return (
              <label
                key={player.playerId}
                htmlFor={id}
                className={cn(
                  'grid min-h-11 cursor-pointer grid-cols-[24px_34px_1fr_auto] items-center gap-2.5 border-t px-4 py-1',
                  checked && 'bg-primary/10'
                )}
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(player.playerId)}
                  className="size-[18px] accent-primary"
                />
                <OvrChip rating={player.overall} />
                <span className="min-w-0">
                  <span className="font-semibold">{player.name}</span>{' '}
                  <span className="text-[13px] text-muted-foreground">
                    {player.position} · age {player.age}
                    {player.status === 'practice_squad' && ' · practice squad'}
                  </span>
                </span>
                <span className="whitespace-nowrap text-right text-[13px] tabular-nums">
                  {formatMoney(player.salary)}{' '}
                  <span className="text-muted-foreground">
                    · {formatYears(player.contractYears)}
                  </span>
                </span>
              </label>
            );
          })}
      </div>
    </fieldset>
  );
}
