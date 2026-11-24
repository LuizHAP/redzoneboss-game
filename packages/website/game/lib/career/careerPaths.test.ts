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

  it('keeps it off the other game screens', () => {
    expect(isCareerPath(gamePaths.game('g-1'))).toBe(false);
    expect(isCareerPath(gamePaths.player(''))).toBe(false);
    expect(isCareerPath(gamePaths.profile)).toBe(false);
  });
});
