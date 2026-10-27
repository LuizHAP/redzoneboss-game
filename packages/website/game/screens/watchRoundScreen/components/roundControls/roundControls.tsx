import { FastForward, Pause, Play, SkipForward } from 'lucide-react';

import type { RoundControlsProps } from './types';

import { Button } from '@game/components/ui/button/button';
import type { RoundSpeed } from '@game/hooks/useRoundClock/types';

const SPEEDS: RoundSpeed[] = [0.5, 1, 2];

export function RoundControls({
  paused,
  onPause,
  speed,
  onSpeed,
  onSkip,
  onSimulateRest,
  isSimulating,
  locked,
  progress,
  complete,
}: RoundControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!complete && (
        <>
          <Button variant="outline" size="sm" onClick={() => onPause(!paused)} disabled={locked}>
            {paused ? (
              <Play className="mr-1 h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="mr-1 h-4 w-4" aria-hidden="true" />
            )}
            {paused ? 'Play' : 'Pause'}
          </Button>
          <div className="flex rounded-md border" role="group" aria-label="Speed">
            {SPEEDS.map((option) => (
              <Button
                key={option}
                variant={option === speed ? 'secondary' : 'ghost'}
                size="sm"
                aria-pressed={option === speed}
                onClick={() => onSpeed(option)}
                disabled={locked}
              >
                {`×${option}`}
              </Button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={onSkip} disabled={locked}>
            <SkipForward className="mr-1 h-4 w-4" aria-hidden="true" />
            Skip to end
          </Button>
        </>
      )}
      {onSimulateRest && !complete && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onSimulateRest}
          disabled={locked}
          className="sm:ml-auto"
        >
          <FastForward className="mr-1 h-4 w-4" aria-hidden="true" />
          {isSimulating ? progress : 'Simulate the rest'}
        </Button>
      )}
    </div>
  );
}
