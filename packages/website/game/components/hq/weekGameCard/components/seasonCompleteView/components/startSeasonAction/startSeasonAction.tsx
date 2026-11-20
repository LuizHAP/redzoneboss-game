import { ArrowRight } from 'lucide-react';
import { useState } from 'react';

import type { StartSeasonActionProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { PlayersLeaveDialog } from '@game/screens/renewalsScreen/components/playersLeaveDialog/playersLeaveDialog';
import { startNextSeason } from '@game/server/actions/season/startNextSeason';

export function StartSeasonAction({ year, leaving = [] }: StartSeasonActionProps) {
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function start() {
    setConfirming(false);
    setStarting(true);
    setFailure(null);
    try {
      const result = await startNextSeason();
      if (!result.ok) setFailure(result.message ?? 'The new season did not start.');
    } catch {
      setFailure('The new season did not start.');
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-2">
      {failure !== null && (
        <p role="alert" className="text-center text-sm text-destructive">
          {failure}
        </p>
      )}
      <Button
        data-testid="start-season-button"
        size="lg"
        className={cn(
          'h-auto min-h-14 w-full whitespace-normal py-3 font-display text-lg font-bold uppercase tracking-wider sm:text-xl sm:tracking-widest',
          starting && 'text-sm normal-case tracking-normal'
        )}
        onClick={() => (leaving.length > 0 ? setConfirming(true) : void start())}
        disabled={starting}
      >
        {starting ? (
          'Running the offseason...'
        ) : (
          <>
            {failure === null ? `Start the ${year} season` : 'Try again'}
            <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
          </>
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        The offseason runs first: everyone gets a year older, ratings move, some veterans retire and
        contracts lose a year.
      </p>
      <PlayersLeaveDialog
        open={confirming}
        leaving={leaving}
        year={year}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void start()}
      />
    </div>
  );
}
