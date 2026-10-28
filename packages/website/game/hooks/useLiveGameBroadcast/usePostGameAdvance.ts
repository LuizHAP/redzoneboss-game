/**
 * Wires the post-game advance flow to the screen, marking the final modal as viewed before
 * advancing.
 */

import * as React from 'react';

import { useAdvanceToNextWeek } from '@game/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';

export interface UsePostGameAdvanceParams {
  /** The week of the game just played */
  week: number;
  goToDashboard: () => void;
  /** Lands on the Central with the recap of the week the advance closed */
  goToRecap: (week: number) => void;
  setHasViewedStatus: (viewed: boolean) => void;
  /** The game was already over when its page opened: its week is not closed from here */
  openedFinished: boolean;
}

export function usePostGameAdvance({
  week,
  goToDashboard,
  goToRecap,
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
    // The game's kickoff decided the week's other games; closing the week reveals them.
    const result = await advance({ week, games: [] });
    if (result === null) return;
    setTimeout(() => (result.ok ? goToRecap(week) : goToDashboard()), 1000);
  }, [setHasViewedStatus, openedFinished, advance, week, goToDashboard, goToRecap]);

  return { isAdvancing: isAdvancing || isLeaving, advanceMessage, handleViewStatusComplete };
}
