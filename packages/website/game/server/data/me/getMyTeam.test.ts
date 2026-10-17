import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { asc } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getMyTeam } from './getMyTeam';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const A = '7a1c2b3a-0000-4000-8000-00000000000a';
const B = '7a1c2b3a-0000-4000-8000-00000000000b';

describe("the player's team", () => {
  let db: Database;
  let teamIds: string[];

  beforeEach(async () => {
    db = await openServerTestDatabase();
    teamIds = (await db.select({ id: teams.id }).from(teams).orderBy(asc(teams.id))).map(
      (row) => row.id
    );
  });

  it("is the team on the player's own record, never another player's", async () => {
    await signUpForTest(db, A, teamIds[0]);
    await signUpForTest(db, B, teamIds[1]);

    const team = await getMyTeam(await playerForTest(A));

    expect(team).toMatchObject({ id: teamIds[0] });
    expect(team).toEqual(
      expect.objectContaining({
        name: expect.any(String),
        city: expect.any(String),
        abbreviation: expect.any(String),
        conference: expect.stringMatching(/^(AFC|NFC)$/),
        division: expect.stringMatching(/^(North|South|East|West)$/),
        primaryColor: expect.any(String),
        secondaryColor: expect.any(String),
      })
    );
  });

  it('is none for a player who has not chosen one', async () => {
    await signUpForTest(db, A);
    await signUpForTest(db, B, teamIds[1]);

    expect(await getMyTeam(await playerForTest(A))).toBeNull();
  });
});
