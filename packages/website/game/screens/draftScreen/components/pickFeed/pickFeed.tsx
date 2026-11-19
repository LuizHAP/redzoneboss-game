import type { DraftPickView } from '@endzone/shared/types/draft';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';
import { Card } from '@game/components/ui/card/card';
import { slotLabel } from '@game/lib/draft/slotLabel';
import { cn } from '@game/lib/utils';

export function PickFeed({ feed }: { feed: DraftPickView[] }) {
  return (
    <Card className="overflow-hidden" aria-labelledby="feed-title">
      <div className="flex items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 id="feed-title" className="text-sm font-semibold uppercase tracking-wider">
          Latest picks
        </h2>
        <span className="text-xs text-muted-foreground">Newest first</span>
      </div>
      <ol>
        {feed.length === 0 && (
          <li className="px-4 py-3 text-sm text-muted-foreground">No picks made yet.</li>
        )}
        {feed.map((pick) => (
          <li
            key={pick.overall}
            className={cn(
              'grid grid-cols-[44px_1fr] gap-x-2 gap-y-0.5 border-t px-4 py-2 first:border-t-0',
              pick.isCoach && 'bg-primary/10'
            )}
          >
            <span className="row-span-2 font-display text-[15px] font-semibold tabular-nums text-muted-foreground">
              {slotLabel(pick)}
            </span>
            <span className="text-xs text-muted-foreground">
              <TeamLabel team={pick.team} />
            </span>
            <span className="text-sm">
              {pick.prospect === null ? (
                <span className="text-muted-foreground">Passed</span>
              ) : (
                <>
                  <strong className="font-semibold">{pick.prospect.name}</strong> ·{' '}
                  {pick.prospect.position}
                </>
              )}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
