import type { DraftNeed } from '@endzone/shared/types/draft';

import { Card } from '@game/components/ui/card/card';
import { needLabel } from '@game/lib/draft/needLabel';

export function TeamNeeds({ needs }: { needs: DraftNeed[] }) {
  return (
    <Card className="overflow-hidden" aria-labelledby="needs-title">
      <div className="border-b px-4 py-3">
        <h2 id="needs-title" className="text-sm font-semibold uppercase tracking-wider">
          Team needs
        </h2>
      </div>
      <ul>
        {needs.length === 0 && (
          <li className="px-4 py-2 text-sm text-muted-foreground">The roster has no gaps.</li>
        )}
        {needs.map((need) => (
          <li
            key={need.position}
            className="flex justify-between gap-2 border-t px-4 py-2 text-sm first:border-t-0"
          >
            <span className="font-semibold">{need.position}</span>
            <span className="text-muted-foreground">{needLabel(need)}</span>
          </li>
        ))}
      </ul>
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
        Auto-pick takes the best prospect left, weighted by these needs.
      </p>
    </Card>
  );
}
