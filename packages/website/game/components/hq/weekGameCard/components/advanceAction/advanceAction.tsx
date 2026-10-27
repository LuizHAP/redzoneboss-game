import { ArrowRight } from 'lucide-react';

import type { AdvanceActionProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';

export function AdvanceAction({
  label,
  isAdvancing,
  advanceMessage,
  failure,
  onAdvance,
  disabled = false,
}: AdvanceActionProps) {
  if (failure !== null) {
    return (
      <div
        role="alert"
        className="space-y-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
      >
        <p className="font-medium">The week did not advance.</p>
        <p className="text-muted-foreground">{failure}</p>
        <Button variant="outline" size="sm" onClick={onAdvance} disabled={isAdvancing || disabled}>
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
        'h-auto min-h-14 w-full whitespace-normal py-3 font-display text-lg font-bold uppercase tracking-wider sm:text-xl sm:tracking-widest',
        isAdvancing && 'text-sm normal-case tracking-normal'
      )}
      onClick={onAdvance}
      disabled={isAdvancing || disabled}
    >
      {isAdvancing ? (
        advanceMessage || 'Advancing...'
      ) : (
        <>
          {label}
          <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
        </>
      )}
    </Button>
  );
}
