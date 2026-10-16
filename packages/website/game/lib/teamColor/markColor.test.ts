import { describe, expect, it } from 'vitest';

import { markColor } from './markColor';
import { contrastRatio } from './readableTeamColor';

const DARK_PANEL = '#1a0a0a';
const LIGHT_PANEL = '#fbf7f6';

// A team's bar on the broadcast's panels took its second color when the first faded into the
// panel: GB's and MIN's gold read as the highlight's amber, and as each other
describe('markColor', () => {
  it("keeps the team's main color where it shows", () => {
    expect(markColor('#E31837', DARK_PANEL)).toBe('#E31837');
    expect(markColor('#0B162A', LIGHT_PANEL)).toBe('#0B162A');
  });

  it("lightens a dark main color on the dark panel until it shows, in the team's own hue", () => {
    for (const [team, color] of [
      ['MIN', '#4F2683'],
      ['GB', '#203731'],
      ['CHI', '#0B162A'],
    ]) {
      const mark = markColor(color!, DARK_PANEL);
      expect(contrastRatio(mark, DARK_PANEL), team).toBeGreaterThanOrEqual(3);
      expect(mark, team).not.toBe(color);
    }
    expect(markColor('#4F2683', DARK_PANEL)).toBe('#7A3EC7');
    expect(markColor('#203731', DARK_PANEL)).toBe('#3C675C');
  });
});
