import { describe, expect, it } from 'vitest';

import { baseSeasonId } from './baseSeasonId';
import { buildDemoRosters } from './buildDemoRosters';
import { demoRostersSchema } from './demoRostersSchema';
import { initTestDatabase } from '../../testing/testDatabase';

const KC = { id: 'team-kc', name: 'Kansas City', city: 'Kansas City', abbreviation: 'KCY' };
const PHI = { id: 'team-phi', name: 'Philadelphia', city: 'Philadelphia', abbreviation: 'PHL' };

async function build() {
  const db = await initTestDatabase();
  return buildDemoRosters(db, await baseSeasonId(db), KC, PHI);
}

describe('buildDemoRosters', () => {
  it('names both teams by their city and keeps no real mark or logo', async () => {
    const rosters = await build();

    for (const [roster, side] of [
      [rosters.sharedHomeRoster!, KC],
      [rosters.sharedAwayRoster!, PHI],
    ] as const) {
      expect(roster.teamName).toBe(side.city);
      expect(roster.teamCity).toBe(side.city);
      expect(roster.teamAbbreviation).toBe(side.abbreviation);
      expect(roster).not.toHaveProperty('teamLogoUrl');
    }
    expect(rosters.homeTeamAbbreviation).toBe('KCY');
    expect(rosters.awayTeamAbbreviation).toBe('PHL');
  });

  it('sets both quarterbacks, draws no injury and leaves the calibration to the server', async () => {
    const rosters = await build();

    expect(rosters.homeQB).toBeTruthy();
    expect(rosters.awayQB).toBeTruthy();
    expect(rosters.drawInjuries).toBe(false);
    expect(rosters.calibration).toBeUndefined();
  });

  it('passes the strict rosters schema once written as JSON', async () => {
    const rosters = JSON.parse(JSON.stringify(await build()));

    expect(demoRostersSchema.safeParse(rosters).success).toBe(true);
  });
});
