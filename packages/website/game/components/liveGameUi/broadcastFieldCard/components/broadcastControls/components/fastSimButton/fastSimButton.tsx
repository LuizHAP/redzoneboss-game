import { useState } from 'react';

import type { FastSimButtonProps } from './types';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';

/** Plays the rest of the game at once, after the coach confirms it with the game paused. */
export function FastSimButton({
  className,
  disabled,
  running,
  onPause,
  onResume,
  onConfirm,
}: FastSimButtonProps) {
  const [asking, setAsking] = useState(false);
  const [pausedToAsk, setPausedToAsk] = useState(false);

  const ask = () => {
    if (running) onPause();
    setPausedToAsk(running);
    setAsking(true);
  };
  const keepPlaying = () => {
    setAsking(false);
    if (pausedToAsk) onResume();
  };
  const simulate = () => {
    setAsking(false);
    onConfirm();
  };

  return (
    <>
      <button
        type="button"
        onClick={ask}
        disabled={disabled}
        title="Play the rest of the game at once"
        className={className}
      >
        FAST SIM
      </button>
      <Dialog open={asking} onOpenChange={(open) => !open && keepPlaying()}>
        <DialogContent
          // Rendered outside the broadcast, so it brings the broadcast's colors with it.
          className="live-broadcast max-w-sm border-broadcast-line bg-broadcast-raised text-broadcast-ink"
          // The game's own Escape opens its pause screen; here Escape only closes the question.
          onEscapeKeyDown={(event) => event.stopPropagation()}
        >
          <DialogTitle className="font-display tracking-[0.06em]">
            Simulate the rest of this game?
          </DialogTitle>
          <DialogDescription className="text-broadcast-muted">
            The server plays every remaining snap and the game goes straight to its final.
          </DialogDescription>
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={keepPlaying}
              className="h-9 rounded-md border border-broadcast-line px-3 font-display text-[13px] tracking-[0.1em] hover:border-broadcast-amber"
            >
              Keep playing
            </button>
            <button
              type="button"
              onClick={simulate}
              className="h-9 rounded-md bg-broadcast-live px-3 font-display text-[13px] tracking-[0.1em] text-white hover:bg-[#b91c1c]"
            >
              Simulate
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
