import { describe, expect, it } from 'vitest';

import { teamLogoForTheme } from './teamLogoForTheme';

describe("a team logo for the page's theme", () => {
  it('is the dark-background version in the dark theme', () => {
    expect(teamLogoForTheme('/teamLogos/nyg.png', true)).toBe('/teamLogos/dark/nyg.png');
  });

  it('is the logo itself in the light theme, or when the site does not serve it', () => {
    expect(teamLogoForTheme('/teamLogos/nyg.png', false)).toBe('/teamLogos/nyg.png');
    expect(teamLogoForTheme('https://cdn.test/nyg.png', true)).toBe('https://cdn.test/nyg.png');
  });
});
