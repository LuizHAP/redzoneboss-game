import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getStandings } from './getStandings';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the division standings', () => {
  it('are the 32 teams, four a division, ranked by record', async () => {
    const db = await openServerTestDatabase();
    const [season] = await db.select().from(seasons);
    const [bears] = await db.select().from(teams).where(eq(teams.abbreviation, 'CHI'));
    await db
      .update(teamStats)
      .set({ wins: 3 })
      .where(and(eq(teamStats.teamId, bears!.id), eq(teamStats.seasonId, season!.id)));

    const standings = await getStandings();

    const divisions = Object.values(standings!).flatMap((conference) => Object.values(conference));
    expect(divisions.map((division) => division.length)).toEqual(Array(8).fill(4));
    expect(standings!.NFC.North[0]).toMatchObject({ teamId: bears!.id, wins: 3, divisionRank: 1 });
    expect(standings!.NFC.North.map((team) => team.divisionRank)).toEqual([1, 2, 3, 4]);
  });

  it('are none before the league has a season', async () => {
    await openServerTestDatabase({ seed: false, referenceData: true });

    expect(await getStandings()).toBeNull();
  });
});
