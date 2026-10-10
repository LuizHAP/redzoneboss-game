/**
 * Broadcast Error State
 *
 * Shown instead of the broadcast when the game fails to load.
 */

import { Button } from '@game/components/ui/button/button';

export interface BroadcastErrorStateProps {
  error: string;
  onBack: () => void;
}

export function BroadcastErrorState({ error, onBack }: BroadcastErrorStateProps) {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="error max-w-md p-6">
        <h2 className="text-lg font-bold mb-2">Error Loading Game</h2>
        <p className="text-muted-foreground">{error}</p>
        <Button variant="outline" className="mt-4" onClick={onBack}>
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
}
