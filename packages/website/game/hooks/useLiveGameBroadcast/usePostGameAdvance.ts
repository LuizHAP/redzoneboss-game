/**
 * Wires the post-game advance flow to the screen, marking the final modal as viewed before
 * advancing.
 */

import * as React from 'react';

import { useAdvanceToNextWeek } from '@game/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';

export interface UsePostGameAdvanceParams {
  gameId: string;
  goToDashboard: () => void;
  setHasViewedStatus: (viewed: boolean) => void;
  /** The game was already over when its page opened: its week is not closed from here */
  openedFinished: boolean;
}

export function usePostGameAdvance({
  gameId,
  goToDashboard,
  setHasViewedStatus,
  openedFinished,
}: UsePostGameAdvanceParams) {
  const { advance, isAdvancing, advanceMessage } = useAdvanceToNextWeek();
  // The final screen stays busy from the press until it leaves, as it did before the flow
  // started reporting its end.
  const [isLeaving, setIsLeaving] = React.useState(false);

  const handleViewStatusComplete = React.useCallback(async () => {
    setHasViewedStatus(true);
    if (openedFinished) {
      goToDashboard();
      return;
    }
    setIsLeaving(true);
    const result = await advance({ gameId });
    if (result === null) return;
    setTimeout(goToDashboard, 1000);
  }, [setHasViewedStatus, openedFinished, advance, gameId, goToDashboard]);

  return { isAdvancing: isAdvancing || isLeaving, advanceMessage, handleViewStatusComplete };
}
