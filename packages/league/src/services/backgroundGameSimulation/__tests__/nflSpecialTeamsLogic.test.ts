import { afterEach, describe, expect, it, vi } from 'vitest';

import { executeNFLFieldGoal } from '../playExecution/nflSpecialTeamsLogic';
import type { BackgroundGameWorker } from '../types';

const kickFrom = (yardLine: number) =>
  executeNFLFieldGoal({
    possession: 'home',
    yardLine,
    homeTeamAbbreviation: 'IND',
  } as BackgroundGameWorker & { homeTeamAbbreviation: string });

// The fallback for a worker without shared rosters made half its kicks from 50 yards out to any
// distance.
describe('a field goal on the legacy path', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [30, 87],
    [45, 72],
  ])('misses from the %s, a %s-yard try, however lucky the kick', (yardLine) => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(kickFrom(yardLine)).toMatchObject({ result: 'missed', points: 0 });
  });

  it('makes a 47-yard kick on the same luck', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(kickFrom(70)).toMatchObject({ result: 'field_goal', points: 3 });
  });
});
