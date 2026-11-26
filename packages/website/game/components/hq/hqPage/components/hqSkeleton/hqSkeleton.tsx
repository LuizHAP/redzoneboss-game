import { HQ_COLUMN } from '../hqContent/hqContent';

import { cn } from '@game/lib/utils';

function Placeholder({ className }: { className: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-muted', className)} />;
}

export function HqSkeleton() {
  return (
    <div
      data-testid="hq-skeleton"
      aria-busy="true"
      aria-label="Loading HQ"
      className="mx-auto flex w-full max-w-7xl flex-col gap-4 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start"
    >
      <div className={HQ_COLUMN}>
        <Placeholder className="order-1 h-72" />
        <Placeholder className="order-2 h-64" />
      </div>
      <div className={HQ_COLUMN}>
        <Placeholder className="order-3 h-48" />
        <Placeholder className="order-4 h-56" />
      </div>
    </div>
  );
}
