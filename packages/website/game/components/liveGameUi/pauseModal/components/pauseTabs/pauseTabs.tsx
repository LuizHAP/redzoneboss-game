import type { PauseTabsProps, TabType } from '../../types';

import { cn } from '@game/lib/utils';

const TABS: Array<{ id: TabType; label: string }> = [
  { id: 'play-by-play', label: 'Jogadas' },
  { id: 'stats', label: 'Estatísticas' },
  { id: 'decisions', label: 'Decisões' },
];

export function PauseTabs({ active, isAwaitingDecision, onSelect }: PauseTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Seções da pausa"
      className="flex gap-1 border-y border-broadcast-line bg-broadcast-page px-2.5 py-2 min-[560px]:px-5"
    >
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onSelect(tab.id)}
          className={cn(
            'flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-md px-1.5 text-[13px] min-[560px]:flex-none min-[560px]:px-[18px] min-[560px]:text-sm',
            active === tab.id
              ? 'bg-broadcast-live font-bold text-white'
              : 'font-medium text-broadcast-ink hover:bg-broadcast-raised'
          )}
        >
          {tab.label}
          {tab.id === 'decisions' && isAwaitingDecision && (
            <span
              data-testid="decision-dot"
              className="h-2 w-2 animate-pulse rounded-full bg-broadcast-amber"
            />
          )}
        </button>
      ))}
    </div>
  );
}
