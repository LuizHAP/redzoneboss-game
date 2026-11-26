import { useState } from 'react';

import { startSeason } from './startSeason';
import type { HqNoSeasonProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { Card } from '@game/components/ui/card/card';
import { useDevelopmentToolsEnabled } from '@game/lib/developmentToolsProvider';

export function HqNoSeason({ onStarted }: HqNoSeasonProps) {
  const developmentTools = useDevelopmentToolsEnabled();
  const [isStarting, setIsStarting] = useState(false);

  const handleStart = async () => {
    setIsStarting(true);
    try {
      await startSeason();
      await onStarted();
    } catch (error) {
      console.error('Error starting season:', error);
      alert('Failed to start season. Please try again.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <Card className="mx-auto mt-10 max-w-lg overflow-hidden border-t-2 border-t-primary">
      <div className="flex flex-col items-center gap-3 p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          {`${new Date().getFullYear()} Season`}
        </p>
        <h2 className="text-3xl font-bold uppercase">No active season</h2>
        <p className="text-sm text-muted-foreground">
          Your franchise is ready. Starting the season generates the 17-week schedule for all 32
          teams.
        </p>
        {developmentTools && (
          <Button
            onClick={() => void handleStart()}
            disabled={isStarting}
            className="mt-2 font-display text-base font-bold uppercase tracking-widest"
          >
            Start season
          </Button>
        )}
      </div>
    </Card>
  );
}
