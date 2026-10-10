import { ArrowRight } from 'lucide-react';

import type { AdvanceActionProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';

export function AdvanceAction({
  nextWeek,
  isAdvancing,
  advanceMessage,
  failure,
  onAdvance,
}: AdvanceActionProps) {
  if (failure !== null) {
    return (
      <div
        role="alert"
        className="space-y-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
      >
        <p className="font-medium">The week did not advance.</p>
        <p className="text-muted-foreground">{failure}</p>
        <Button variant="outline" size="sm" onClick={onAdvance} disabled={isAdvancing}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <Button
      data-testid="hq-advance-button"
      size="lg"
      className={cn(
        'h-14 w-full font-display text-xl font-bold uppercase tracking-widest',
        isAdvancing && 'text-sm normal-case tracking-normal'
      )}
      onClick={onAdvance}
      disabled={isAdvancing}
    >
      {isAdvancing ? (
        advanceMessage || 'Advancing...'
      ) : (
        <>
          Advance to week {nextWeek}
          <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
        </>
      )}
    </Button>
  );
}
