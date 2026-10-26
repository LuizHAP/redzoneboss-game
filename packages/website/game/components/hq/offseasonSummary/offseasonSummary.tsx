import type { HubOffseasonPlayer, HubRatingChange } from '@endzone/shared/types/hub';
import { ArrowRight } from 'lucide-react';

import type { OffseasonSummaryProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

const SECTION =
  'px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';
const name = (player: HubOffseasonPlayer) => `${player.firstName.charAt(0)}. ${player.lastName}`;

function Position({ position }: { position: string }) {
  return (
    <span className="min-w-10 shrink-0 rounded border px-1.5 py-0.5 text-center font-display text-xs font-semibold">
      {position}
    </span>
  );
}

function ChangeList({
  title,
  rows,
  tone,
}: {
  title: string;
  rows: HubRatingChange[];
  tone: 'up' | 'down';
}) {
  return (
    <div className="min-w-0 flex-1 basis-64">
      <p className={SECTION}>{title}</p>
      {rows.length === 0 ? (
        <p className="px-4 py-2 text-sm text-muted-foreground">Nobody this time.</p>
      ) : (
        <ul>
          {rows.map(({ player, before, after }) => (
            <li key={player.id} className="flex items-center gap-2.5 px-4 py-2">
              <Position position={player.position} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{name(player)}</span>
                <span className="block text-xs text-muted-foreground">Age {player.age}</span>
              </span>
              <span className="text-sm text-muted-foreground">{before} →</span>
              <span className="font-display text-xl font-bold">{after}</span>
              <span
                className={cn(
                  'w-8 text-right font-display text-sm font-semibold',
                  tone === 'up'
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                )}
              >
                {after > before ? `+${after - before}` : `−${before - after}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function OffseasonSummary({ summary }: OffseasonSummaryProps) {
  return (
    <HqBlock
      title={`The ${summary.year} offseason`}
      link={{ to: gamePaths.roster, label: 'Roster', feature: 'central.offseason_summary' }}
      bodyClassName="p-0 pb-2"
    >
      <p className="px-4 pt-3 text-sm text-muted-foreground">
        Everyone is a year older. Here is what changed on your roster.
      </p>
      <p className={SECTION}>Retired · {summary.retirements.length}</p>
      {summary.retirements.length === 0 ? (
        <p className="px-4 py-2 text-sm text-muted-foreground">Nobody retired from your team.</p>
      ) : (
        <ul>
          {summary.retirements.map(({ player, seasons, replacedBy, slot }) => (
            <li
              key={player.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5"
            >
              <span className="flex min-w-0 flex-1 basis-52 items-center gap-2.5">
                <Position position={player.position} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{name(player)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {`Retired at ${player.age} · ${player.overall} OVR · ${seasons} seasons`}
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="flex min-w-0 flex-1 basis-52 items-center gap-2.5">
                <span className="shrink-0 rounded bg-amber-500/15 px-1.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
                  Rookie
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{name(replacedBy)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {`Age ${replacedBy.age} · ${replacedBy.overall} OVR · takes the ${slot} spot`}
                  </span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap">
        <ChangeList title="Biggest risers" rows={summary.risers} tone="up" />
        <ChangeList title="Biggest fallers" rows={summary.fallers} tone="down" />
      </div>
    </HqBlock>
  );
}
