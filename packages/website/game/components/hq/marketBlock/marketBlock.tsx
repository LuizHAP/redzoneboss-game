import type { MarketBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { WindowPill } from '@game/components/market/windowPill/windowPill';
import { formatMoney } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

const LABEL = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';

export function MarketBlock({ market, roster }: MarketBlockProps) {
  const { salaryCap, salaryFloor } = roster;
  const payroll = salaryCap - market.space;
  const over = market.space < 0;
  const share = salaryCap > 0 ? Math.min(Math.max(payroll / salaryCap, 0), 1) * 100 : 100;
  const floorAt = salaryCap > 0 ? Math.min(salaryFloor / salaryCap, 1) * 100 : 0;
  const open = market.window !== 'closed';

  return (
    <HqBlock
      title="Market"
      headerAction={
        <div className="flex items-center gap-3">
          <WindowPill window={market.window} />
          <HqLink to={gamePaths.market} label="Open market" feature="central.market" />
        </div>
      }
      bodyClassName="p-0"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4 p-4">
        <div>
          <div className={LABEL}>Cap space</div>
          <div
            className={cn(
              'font-display text-3xl font-bold leading-tight tabular-nums',
              over ? 'text-red-500' : 'text-green-600 dark:text-green-400'
            )}
          >
            {formatMoney(market.space)}
          </div>
          <div className="text-xs text-muted-foreground">of the {formatMoney(salaryCap)} cap</div>
        </div>
        <div>
          <div className={LABEL}>Free agents</div>
          <div className="font-display text-3xl font-bold leading-tight tabular-nums">
            {market.freeAgentCount}
          </div>
          <div className="text-xs text-muted-foreground">
            {open ? 'open to offers now' : 'opens when the season ends'}
          </div>
        </div>
      </div>
      <div className="px-4 pb-4">
        <div
          className="relative h-2 rounded-full bg-muted"
          role="img"
          aria-label={`Payroll ${formatMoney(payroll)} of a ${formatMoney(salaryCap)} cap`}
        >
          <div
            className={cn('h-full rounded-full', over ? 'bg-red-500' : 'bg-primary')}
            style={{ width: `${share}%` }}
          />
          <div
            className="absolute -bottom-[3px] -top-[3px] w-0.5 bg-foreground"
            style={{ left: `${floorAt}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
          <span>
            Payroll {formatMoney(payroll)} · floor {formatMoney(salaryFloor)}
          </span>
          <span>Cap {formatMoney(salaryCap)}</span>
        </div>
      </div>
    </HqBlock>
  );
}
