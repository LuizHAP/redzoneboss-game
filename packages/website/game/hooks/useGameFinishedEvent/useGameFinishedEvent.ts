import { useEffect, useRef } from 'react';

import { trackGameEvent } from '@game/lib/analytics/gameAnalytics';

export interface GameFinishedEventParams {
  gameId: string;
  isOver: boolean;
  /** A game opened after it ended was finished before, and counted then */
  openedFinished: boolean;
}

/** Counts a game once, when it ends on the player's screen. */
export function useGameFinishedEvent({ gameId, isOver, openedFinished }: GameFinishedEventParams) {
  const counted = useRef<string | null>(null);

  useEffect(() => {
    if (!isOver || openedFinished || counted.current === gameId) return;
    counted.current = gameId;
    trackGameEvent('game_finished', { gameId });
  }, [gameId, isOver, openedFinished]);
}
