import { describe, expect, it } from 'vitest';

import { contrastRatio, mixColors, readableTeamColor, THEME_SURFACES } from './readableTeamColor';

// The 32 teams' primary and secondary colors, as the reference data stores them
const TEAM_COLORS: Record<string, [string, string]> = {
  ARI: ['#97233F', '#000000'],
  ATL: ['#A71930', '#000000'],
  BAL: ['#241773', '#9E7C0C'],
  BUF: ['#00338D', '#C60C30'],
  CAR: ['#0085CA', '#101820'],
  CHI: ['#0B162A', '#C83803'],
  CIN: ['#FB4F14', '#000000'],
  CLE: ['#311D00', '#FF3C00'],
  DAL: ['#003594', '#869397'],
  DEN: ['#002244', '#FB4F14'],
  DET: ['#0076B6', '#B0B7BC'],
  GB: ['#203731', '#FFB612'],
  HOU: ['#03202F', '#A71930'],
  IND: ['#002C5F', '#A2AAAD'],
  JAX: ['#006778', '#D7A22A'],
  KC: ['#E31837', '#FFB81C'],
  LAC: ['#0080C6', '#FFC20E'],
  LAR: ['#003594', '#FFA300'],
  LV: ['#000000', '#A5ACAF'],
  MIA: ['#008E97', '#FC4C02'],
  MIN: ['#4F2683', '#FFC62F'],
  NE: ['#002244', '#C60C30'],
  NO: ['#D3BC8D', '#101820'],
  NYG: ['#0B2265', '#A71930'],
  NYJ: ['#125740', '#FFFFFF'],
  PHI: ['#004C54', '#A5ACAF'],
  PIT: ['#FFB612', '#101820'],
  SEA: ['#002244', '#69BE28'],
  SF: ['#AA0000', '#B3995D'],
  TB: ['#D50A0A', '#FF7900'],
  TEN: ['#0C2340', '#4B92DB'],
  WAS: ['#5A1414', '#FFB612'],
};

const ALL_COLORS = Object.entries(TEAM_COLORS).flatMap(([team, [primary, secondary]]) => [
  [`${team} primary`, primary],
  [`${team} secondary`, secondary],
]);

function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

// Green Bay's green nearly vanished on the dark theme, and light team colors vanish on the light one.
describe('readableTeamColor', () => {
  it.each(['dark', 'light'] as const)(
    "reads at 4.5:1 or more on the %s theme's hardest surface, for all 32 teams' colors",
    (theme) => {
      for (const [, color] of ALL_COLORS) {
        const readable = readableTeamColor(color!, theme);
        expect(contrastRatio(readable, THEME_SURFACES[theme])).toBeGreaterThanOrEqual(4.5);
      }
    }
  );

  it("lightens the Packers' green on the dark theme and keeps it green", () => {
    const readable = readableTeamColor('#203731', 'dark');

    expect(readable).not.toBe('#203731');
    expect(Math.abs(hue(readable) - hue('#203731'))).toBeLessThan(3);
  });

  it('leaves a color that already reads as it is', () => {
    expect(readableTeamColor('#FFB612', 'dark')).toBe('#FFB612');
    expect(readableTeamColor('#002244', 'light')).toBe('#002244');
  });

  it('checks a text on a panel that is dark in both themes against that panel', () => {
    const readable = readableTeamColor('#002244', '#000000');

    expect(contrastRatio(readable, '#000000')).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['dark', '#4B92DB'],
    ['light', '#C60C30'],
  ] as const)(
    "measures a %s theme text against the team's own 19%% tint behind it (%s)",
    (theme, color) => {
      const tinted = mixColors(color, THEME_SURFACES[theme], 0.19);

      expect(contrastRatio(color, THEME_SURFACES[theme])).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color, tinted)).toBeLessThan(4.5);
      expect(contrastRatio(readableTeamColor(color, theme, 0.19), tinted)).toBeGreaterThanOrEqual(
        4.5
      );
    }
  );
});
