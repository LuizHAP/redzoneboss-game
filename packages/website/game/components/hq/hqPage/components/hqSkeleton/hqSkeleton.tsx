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
      className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_2.4fr_1.15fr] lg:items-start"
    >
      <div className={HQ_COLUMN}>
        <Placeholder className="order-3 h-44" />
        <Placeholder className="order-7 h-56" />
      </div>
      <div className={HQ_COLUMN}>
        <Placeholder className="order-1 h-80" />
        <Placeholder className="order-4 h-64" />
        <Placeholder className="order-5 h-48" />
      </div>
      <div className={HQ_COLUMN}>
        <Placeholder className="order-2 h-52" />
        <Placeholder className="order-6 h-56" />
      </div>
    </div>
  );
}
