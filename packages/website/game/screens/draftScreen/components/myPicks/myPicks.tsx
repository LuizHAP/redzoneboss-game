import type { DraftPickView } from '@endzone/shared/types/draft';

import { Card } from '@game/components/ui/card/card';
import { slotLabel } from '@game/lib/draft/slotLabel';
import { cn } from '@game/lib/utils';

function who(pick: DraftPickView, onClock: boolean): { text: string; className: string } {
  if (pick.prospect !== null) {
    return {
      text: `${pick.prospect.name} · ${pick.prospect.position}`,
      className: 'font-semibold',
    };
  }
  if (pick.outcome === 'passed') return { text: 'Passed', className: 'text-muted-foreground' };
  if (onClock) return { text: 'On the clock', className: 'font-semibold text-primary' };
  return { text: '—', className: 'text-muted-foreground' };
}

export function MyPicks({
  picks,
  clockOverall,
}: {
  picks: DraftPickView[];
  clockOverall: number | null;
}) {
  return (
    <Card className="overflow-hidden" aria-labelledby="mine-title">
      <div className="border-b px-4 py-3">
        <h2 id="mine-title" className="text-sm font-semibold uppercase tracking-wider">
          Your picks
        </h2>
      </div>
      <ul>
        {picks.map((pick) => {
          const entry = who(pick, pick.overall === clockOverall);
          return (
            <li
              key={pick.overall}
              className="flex justify-between gap-2 border-t px-4 py-2 text-sm first:border-t-0"
            >
              <span className="tabular-nums text-muted-foreground">{slotLabel(pick)}</span>
              <span className={cn(entry.className)}>{entry.text}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
