import { Eye, FastForward } from 'lucide-react';

import type { PlayoffChoicesActionProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

const CHOICE =
  'h-auto min-h-12 whitespace-normal py-2.5 font-display text-base font-bold uppercase tracking-wider';

export function PlayoffChoicesAction({
  choices,
  isAdvancing,
  onSimulateRest,
  onWatch,
  onRetry,
  isSimulating,
  progress,
  failure,
}: PlayoffChoicesActionProps) {
  if (failure !== null) {
    return (
      <div
        role="alert"
        className="space-y-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
      >
        <p className="font-medium">The playoffs did not finish advancing.</p>
        <p className="text-muted-foreground">{failure}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isSimulating || isAdvancing}
        >
          Try again
        </Button>
      </div>
    );
  }

  const busy = isSimulating || isAdvancing;
  return (
    <div className="grid gap-2 sm:grid-cols-2" data-testid="playoff-choices">
      {choices.simulateRest && (
        <Button
          variant="secondary"
          className={cn(CHOICE, isSimulating && 'text-sm normal-case tracking-normal')}
          disabled={busy}
          onClick={() => {
            trackEvent('feature_used', { feature: 'central.simulate_rest' });
            onSimulateRest();
          }}
        >
          {isSimulating ? (
            progress
          ) : (
            <>
              <FastForward className="mr-2 h-4 w-4" aria-hidden="true" />
              Simulate the rest
            </>
          )}
        </Button>
      )}
      {choices.watch && (
        <Button
          variant="secondary"
          className={cn(CHOICE, !choices.simulateRest && 'sm:col-span-2')}
          disabled={busy}
          onClick={() => {
            trackEvent('feature_used', { feature: 'central.watch_games' });
            onWatch();
          }}
        >
          <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
          Watch the games
        </Button>
      )}
    </div>
  );
}
