import { describe, expect, it } from 'vitest';

import { isCareerPath } from './careerPaths';

import { gamePaths } from '@game/navigation/gamePaths';

describe('isCareerPath', () => {
  it('puts the career bar on the career screens', () => {
    expect(isCareerPath(gamePaths.news)).toBe(true);
    expect(isCareerPath(gamePaths.standings)).toBe(true);
  });

  it("puts it on a player's page too", () => {
    expect(isCareerPath(gamePaths.player('00-0032764'))).toBe(true);
  });

  it('puts it on the groups screens, the list, the forms and each group', () => {
    expect(isCareerPath(gamePaths.groups)).toBe(true);
    expect(isCareerPath(gamePaths.groupsNew)).toBe(true);
    expect(isCareerPath(gamePaths.groupsJoin())).toBe(true);
    expect(isCareerPath(gamePaths.group('2f8c1d7e-0000-4000-8000-000000000001'))).toBe(true);
  });

  it('keeps it off a path that only starts with groups', () => {
    expect(isCareerPath('/play/groupsx')).toBe(false);
  });

  it('keeps it off the other game screens', () => {
    expect(isCareerPath(gamePaths.game('g-1'))).toBe(false);
    expect(isCareerPath(gamePaths.player(''))).toBe(false);
    expect(isCareerPath(gamePaths.profile)).toBe(false);
  });
});
