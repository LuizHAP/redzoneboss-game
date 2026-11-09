import type { RecapHighlightsProps } from './types';

import { NEWS_TYPE_LABELS } from '@game/lib/news/newsTypeLabels';

export function RecapHighlights({ highlights }: RecapHighlightsProps) {
  return (
    <ul aria-label="Week highlights" className="border-t">
      {highlights.map((item) => (
        <li key={item.id} className="flex flex-col gap-0.5 border-b px-6 py-2 last:border-b-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {NEWS_TYPE_LABELS[item.type]}
          </span>
          <span className="font-display text-sm font-semibold leading-tight">{item.title}</span>
        </li>
      ))}
    </ul>
  );
}
