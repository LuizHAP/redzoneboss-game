import type { ScenarioStanding } from '../services/fastForward/scenario/scenarioStanding/types';
import type { CareerPosition } from '../services/fastForward/types';

export const TOTAL_WEEKS_FOR_TEST = 17;

export function positionForTest(
  stage: CareerPosition['stage'],
  week: number,
  year = 2026
): CareerPosition {
  return { seasonId: `season-${year}`, year, week, totalWeeks: TOTAL_WEEKS_FOR_TEST, stage };
}

// A team at week 1 of a regular season, before any game, unless the test says otherwise.
export function standingForTest(overrides: Partial<ScenarioStanding> = {}): ScenarioStanding {
  return {
    position: positionForTest('regular', 1),
    teamId: 'team-kc',
    conference: 'AFC',
    seed: null,
    finish: null,
    teamGame: { id: 'game-1', status: 'scheduled' },
    openDismissal: false,
    winPoints: 0,
    bestOtherWinPoints: 0,
    lostLastGame: false,
    lastConferenceWeek: false,
    ...overrides,
  };
}
