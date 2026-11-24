import type { StatBlockCardProps } from './types';

import { Card } from '@game/components/ui/card/card';

export function StatBlockCard({ block }: StatBlockCardProps) {
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b px-4 py-3 font-display text-sm font-semibold uppercase tracking-wider">
        {block.title}
      </h2>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 px-4 pb-3 pt-2 text-sm">
        {block.rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="text-right font-display text-base font-semibold tabular-nums">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
