import Link from 'next/link';

import type { MarketHeaderProps } from './types';

import { WindowPill } from '@game/components/market/windowPill/windowPill';
import { gamePaths } from '@game/navigation/gamePaths';

export function MarketHeader({ window }: MarketHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <Link href={gamePaths.dashboard} className="text-[13px] font-semibold text-primary">
          ← HQ
        </Link>
        <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-wide">Market</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign free agents, release players and trade with the other 31 teams, inside the salary
          cap.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <WindowPill window={window} />
        <span className="text-[13px] text-muted-foreground">
          {window === 'closed'
            ? 'Reopens when the season ends'
            : 'Offers close when the playoffs start'}
        </span>
      </div>
    </div>
  );
}
