import type { StatBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';

export function StatBlock({ title, rows }: StatBlockProps) {
  return (
    <HqBlock title={title} bodyClassName="px-4 pb-3 pt-2">
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="text-right font-display text-base font-semibold tabular-nums">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </HqBlock>
  );
}
