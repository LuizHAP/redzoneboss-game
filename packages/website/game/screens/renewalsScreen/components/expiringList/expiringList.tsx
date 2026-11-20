import type { RenewalRow } from '@endzone/shared/types/renewal';

import type { ExpiringListProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';

function chip(row: RenewalRow) {
  if (row.status === 'renewed') return { tone: 'good', label: 'Renewed' } as const;
  if (row.status === 'refused')
    return { tone: 'bad', label: `Refused · ${row.refusal ?? 'cold'}` } as const;
  return { tone: 'mid', label: 'To renew' } as const;
}

export function ExpiringList({ rows, selectedId, onSelect }: ExpiringListProps) {
  return (
    <section
      aria-label="Contracts ending"
      className="min-w-0 flex-[1_1_480px] overflow-hidden rounded-lg border bg-card"
    >
      <h2 className="border-b px-4 py-3 font-display text-sm font-semibold uppercase tracking-wider">
        Contracts ending · {rows.length} players
      </h2>
      <ul>
        {rows.map((row) => {
          const status = chip(row);
          const selected = row.playerId === selectedId;
          return (
            <li key={row.playerId} className="border-t first:border-t-0">
              <button
                type="button"
                onClick={() => onSelect(row.playerId)}
                aria-pressed={selected}
                className={cn(
                  'flex min-h-14 w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-left',
                  selected && 'bg-primary/10 shadow-[inset_3px_0_0_hsl(var(--primary))]'
                )}
              >
                <span className="min-w-[10rem] flex-1">
                  <span className="block font-display text-base font-semibold uppercase">
                    {row.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {row.position} · age {row.age} · asks {formatMoney(row.askSalary)} ·{' '}
                    {formatYears(row.askYears)}
                  </span>
                </span>
                <OvrChip rating={row.overall} />
                <span className="w-20 text-right text-sm tabular-nums">
                  {formatMoney(row.salary)}
                </span>
                <JobPill tone={status.tone}>{status.label}</JobPill>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
