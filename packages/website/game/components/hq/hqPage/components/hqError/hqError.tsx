import type { HqErrorProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { Card } from '@game/components/ui/card/card';

export function HqError({ onRetry }: HqErrorProps) {
  return (
    <Card role="alert" className="mx-auto mt-10 max-w-md">
      <div className="flex flex-col items-center gap-3 p-8 text-center">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-primary font-display text-xl font-bold text-primary"
          aria-hidden="true"
        >
          !
        </span>
        <h2 className="text-2xl font-bold uppercase">Couldn&apos;t load your franchise</h2>
        <p className="text-sm text-muted-foreground">
          The server didn&apos;t respond. Your save is safe — nothing was simulated.
        </p>
        <Button
          onClick={onRetry}
          className="mt-2 font-display text-base font-bold uppercase tracking-widest"
        >
          Try again
        </Button>
      </div>
    </Card>
  );
}
