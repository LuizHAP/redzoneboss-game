import { teams } from '@endzone/database/schema/teams';
import { startersWithout } from '@endzone/engine/injuries/startersWithout/startersWithout';
import { describe, expect, it } from 'vitest';

import { determineStarters } from './determineStarters';
import { prepareTeamRoster } from './prepareTeamRoster';
import { initTestDatabase } from '../../testing/testDatabase';

describe('startersWithout and the league determineStarters', () => {
  it('choose the same starters for every team of the league when nobody is hurt', async () => {
    const db = await initTestDatabase();

    const teamIds = (await db.select({ id: teams.id }).from(teams)).map((team) => team.id);
    expect(teamIds).toHaveLength(32);

    for (const teamId of teamIds) {
      const roster = await prepareTeamRoster(db, teamId);

      expect(startersWithout(roster)).toEqual(determineStarters(roster.players));
    }
  });
});
