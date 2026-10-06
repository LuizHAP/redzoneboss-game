/**
 * Drives the post-game flow: save the live result, simulate the rest of the
 * week, advance the season week, then return to the dashboard.
 *
 * The flow itself lives in ./advanceWeekFlow.ts (save-live-result →
 * the game's week → week/:n → simulate → advance-week) so this hook stays a thin
 * state wrapper under the 100-line limit.
 */

import type { SimulationEvent, TeamSimulationStats } from '@endzone/shared/types/simulation';
import * as React from 'react';

import { runAdvanceWeekFlow } from './advanceWeekFlow';

export interface UseAdvanceToNextWeekParams {
  gameId: string;
  homeScore: number;
  awayScore: number;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  plays: SimulationEvent[];
  goToDashboard: () => void;
}

export interface UseAdvanceToNextWeekResult {
  advance: () => Promise<void>;
  isAdvancing: boolean;
  advanceMessage: string;
}

export function useAdvanceToNextWeek({
  gameId,
  homeScore,
  awayScore,
  homeTeamStats,
  awayTeamStats,
  plays,
  goToDashboard,
}: UseAdvanceToNextWeekParams): UseAdvanceToNextWeekResult {
  const [isAdvancing, setIsAdvancing] = React.useState(false);
  const [advanceMessage, setAdvanceMessage] = React.useState('');

  const advance = React.useCallback(async () => {
    setIsAdvancing(true);
    await runAdvanceWeekFlow({
      gameId,
      homeScore,
      awayScore,
      homeTeamStats,
      awayTeamStats,
      plays,
      setMessage: setAdvanceMessage,
      goToDashboard,
    });
  }, [gameId, homeScore, awayScore, homeTeamStats, awayTeamStats, plays, goToDashboard]);

  return { advance, isAdvancing, advanceMessage };
}
