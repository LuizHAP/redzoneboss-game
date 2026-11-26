import type { DecisionRowProps } from './types';

import { ROW_CLASS, TONE_DOT } from '@game/components/hq/decisionsStrip/decisionsStrip.constants';
import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { cn } from '@game/lib/utils';

export function DecisionRow({ row }: DecisionRowProps) {
  return (
    <li className={ROW_CLASS}>
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', TONE_DOT[row.tone])} />
      <span className="min-w-0 flex-1 basis-48">
        <span className="font-semibold">{row.title}</span>
        <span className="text-muted-foreground"> · {row.detail}</span>
      </span>
      <HqLink
        to={row.to}
        label={row.cta}
        feature={row.feature}
        className="inline-flex min-h-11 items-center whitespace-nowrap text-[13px] lg:min-h-8"
      />
    </li>
  );
}
