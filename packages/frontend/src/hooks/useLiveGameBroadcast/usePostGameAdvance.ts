/**
 * Wires the post-game advance flow to the screen: pulls the final score and
 * stats out of game state, and marks the final modal as viewed before advancing.
 */

import type {
  SimulationEvent,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';
import * as React from 'react';

import { useAdvanceToNextWeek } from '@/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';

export interface UsePostGameAdvanceParams {
  gameId: string;
  gameState: SimulationGameState | null;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  plays: SimulationEvent[];
  goToDashboard: () => void;
  setHasViewedStatus: (viewed: boolean) => void;
}

export function usePostGameAdvance({
  gameId,
  gameState,
  homeTeamStats,
  awayTeamStats,
  plays,
  goToDashboard,
  setHasViewedStatus,
}: UsePostGameAdvanceParams) {
  const { advance, isAdvancing, advanceMessage } = useAdvanceToNextWeek({
    gameId,
    homeScore: gameState?.score.home || 0,
    awayScore: gameState?.score.away || 0,
    homeTeamStats,
    awayTeamStats,
    plays,
    goToDashboard,
  });

  const handleViewStatusComplete = React.useCallback(async () => {
    setHasViewedStatus(true);
    await advance();
  }, [setHasViewedStatus, advance]);

  return { isAdvancing, advanceMessage, handleViewStatusComplete };
}
