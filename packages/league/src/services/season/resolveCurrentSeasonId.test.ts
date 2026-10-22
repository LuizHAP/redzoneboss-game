import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { eq, isNull } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { resolveCurrentSeasonId } from './resolveCurrentSeasonId';
import { accountForTest } from '../../testing/accountForTest';
import { startCareer } from '../career/startCareer';

describe('resolveCurrentSeasonId', () => {
  it("never answers a career's season, even one of a later year", async () => {
    const db = await createTestDatabase();
    const career = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000b1'),
      'team-cin'
    );
    await db.update(seasons).set({ year: 2099 }).where(eq(seasons.id, career.seasonId));
    const [base] = await db.select().from(seasons).where(isNull(seasons.careerId));

    expect(await resolveCurrentSeasonId(db)).toBe(base!.id);
  });
});
