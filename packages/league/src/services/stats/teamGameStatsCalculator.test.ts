import type { Play } from '@endzone/database/schema/schema';
import { describe, expect, it } from 'vitest';

import { computeTeamGameStatsFromPlays } from './teamGameStatsCalculator';

const HOME = 'team-gb';
const AWAY = 'team-ind';

function fieldGoal(id: string, teamId: string, result: 'missed' | 'field_goal'): Play {
  return {
    id,
    sequence: 0,
    gameId: 'game-1',
    quarter: 2,
    time: '13:00',
    down: 4,
    distance: 10,
    yardLine: 70,
    playType: 'field_goal',
    result,
    yardsGained: 0,
    playerId: null,
    secondaryPlayerId: null,
    defensivePlayerId: null,
    description: id,
    teamId,
    isScoring: result === 'field_goal',
    createdAt: '2026-10-14T00:00:00Z',
  };
}

// GB x IND's summary read 1/1 - 1/1 for a game whose plays had 0/1 and 2/2. After "Sim to End"
// the summary shows this count, built from the stored plays.
describe('computeTeamGameStatsFromPlays', () => {
  it('counts a missed field goal and two made ones for the teams that kicked them', () => {
    const { home, away } = computeTeamGameStatsFromPlays(
      [
        fieldGoal('gb-47-no-good', HOME, 'missed'),
        fieldGoal('ind-87-good', AWAY, 'field_goal'),
        fieldGoal('ind-21-good', AWAY, 'field_goal'),
      ],
      HOME,
      AWAY
    );

    expect(home).toMatchObject({ fieldGoalsAttempted: 1, fieldGoalsMade: 0 });
    expect(away).toMatchObject({ fieldGoalsAttempted: 2, fieldGoalsMade: 2 });
  });
});
