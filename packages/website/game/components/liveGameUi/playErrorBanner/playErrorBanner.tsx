/**
 * Play Error Banner
 *
 * Shown when the server could not run the next play: the game waits, paused, until the user
 * tries again, rather than making a play up.
 */

import { AlertTriangle, RotateCcw } from 'lucide-react';

import { Button } from '@game/components/ui/button/button';

export interface PlayErrorBannerProps {
  message: string;
  onRetry: () => void;
}

export function PlayErrorBanner({ message, onRetry }: PlayErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-red-500/40 bg-red-950/60 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
        <div>
          <p className="font-semibold text-red-200">The next play could not be run</p>
          <p className="text-sm text-red-300/80">{message}. The game is paused.</p>
        </div>
      </div>
      <Button variant="outline" onClick={onRetry} className="shrink-0 gap-2">
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Try again
      </Button>
    </div>
  );
}
