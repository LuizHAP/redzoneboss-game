'use client';

import Link from 'next/link';

import type { AgendaLinkRowProps } from './types';

import {
  ROW_ACTION_CLASS,
  ROW_CLASS,
  ROW_REASON_CLASS,
  ROW_TEXT_CLASS,
  ROW_TITLE_CLASS,
  TONE_DOT,
} from '@game/components/hq/agendaCard/agendaCard.constants';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function AgendaLinkRow({ item, position, itemCount }: AgendaLinkRowProps) {
  function opened() {
    trackEvent('agenda_item_opened', { item: item.type, position, item_count: itemCount });
    if (item.feature !== null) trackEvent('feature_used', { feature: item.feature });
  }

  return (
    <li className={ROW_CLASS}>
      <span
        aria-hidden="true"
        className={cn('size-2 shrink-0 rounded-full', TONE_DOT[item.tone])}
      />
      <span className={ROW_TEXT_CLASS}>
        <span className={ROW_TITLE_CLASS}>{item.title}</span>
        <span className="hidden text-muted-foreground sm:inline"> · </span>
        <span className={ROW_REASON_CLASS}>{item.reason}</span>
      </span>
      <Link href={item.to} onClick={opened} className={ROW_ACTION_CLASS}>
        {item.cta}
        <span aria-hidden="true"> →</span>
      </Link>
    </li>
  );
}
