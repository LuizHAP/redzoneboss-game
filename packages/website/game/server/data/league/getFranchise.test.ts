import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { getFranchise } from './getFranchise';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('a franchise', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it('comes with its stadium', async () => {
    const [team] = await db.select().from(teams).limit(1);

    expect(await getFranchise(team!.id)).toMatchObject({
      id: team!.id,
      abbreviation: team!.abbreviation,
      stadiumId: team!.stadiumId,
      stadium: {
        id: team!.stadiumId,
        name: expect.any(String),
        capacity: expect.any(Number),
        surfaceType: expect.stringMatching(/^(grass|turf)$/),
        roofType: expect.stringMatching(/^(open|dome|retractable)$/),
      },
    });
  });

  it('is none for a team that does not exist', async () => {
    expect(await getFranchise('no-such-team')).toBeNull();
  });
});
