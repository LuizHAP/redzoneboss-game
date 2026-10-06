/**
 * Wires the post-game advance flow to the screen, marking the final modal as viewed before
 * advancing.
 */

import * as React from 'react';

import { useAdvanceToNextWeek } from '@/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';

export interface UsePostGameAdvanceParams {
  gameId: string;
  goToDashboard: () => void;
  setHasViewedStatus: (viewed: boolean) => void;
}

export function usePostGameAdvance({
  gameId,
  goToDashboard,
  setHasViewedStatus,
}: UsePostGameAdvanceParams) {
  const { advance, isAdvancing, advanceMessage } = useAdvanceToNextWeek({ gameId, goToDashboard });

  const handleViewStatusComplete = React.useCallback(async () => {
    setHasViewedStatus(true);
    await advance();
  }, [setHasViewedStatus, advance]);

  return { isAdvancing, advanceMessage, handleViewStatusComplete };
}
