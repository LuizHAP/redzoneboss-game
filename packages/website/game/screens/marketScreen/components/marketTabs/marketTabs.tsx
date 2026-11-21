import Link from 'next/link';

import type { MarketTabsProps } from './types';

import { marketAddress } from '@game/lib/market/marketAddress';
import { cn } from '@game/lib/utils';

import type { MarketTab } from '@/lib/analytics/eventProperties';

const TABS: Array<{ id: MarketTab; label: string }> = [
  { id: 'cap', label: 'Cap' },
  { id: 'free_agents', label: 'Free agents' },
  { id: 'trades', label: 'Trades' },
];

export function MarketTabs({ tab, filters }: MarketTabsProps) {
  return (
    <nav aria-label="Market" className="flex gap-1 border-b">
      {TABS.map(({ id, label }) => (
        <Link
          key={id}
          href={marketAddress(id, filters)}
          scroll={false}
          aria-current={id === tab ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3.5 font-display text-sm font-semibold uppercase tracking-wider',
            id === tab
              ? 'border-primary text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
