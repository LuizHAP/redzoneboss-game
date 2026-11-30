import { injuries } from '@endzone/database/schema/injuries';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { healCareerInjuries } from './healCareerInjuries';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { careerForInjuries, hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { initTestDatabase } from '../../testing/testDatabase';

describe('healCareerInjuries', () => {
  it('heals every open injury of the career, a season-ending one included, and no other career', async () => {
    const db = await initTestDatabase();
    const { career, playerIds } = await careerForInjuries(db);
    const other = await careerSeasonForTest(db, 'team-cin');
    await hurtInWeek(db, career, 3, [
      injuryForTest(playerIds[0]!, { weeks: 6 }),
      injuryForTest(playerIds[1]!, { weeks: null, name: 'knee' }),
    ]);
    await hurtInWeek(db, other, 3, [injuryForTest(playerIds[2]!, { teamId: 'team-cin' })]);

    expect(await healCareerInjuries(db, career.id)).toEqual({ healed: 2 });

    const rows = await db.select().from(injuries);
    expect(
      rows.filter((row) => row.careerId === career.id).every((row) => row.status === 'healed')
    ).toBe(true);
    expect(rows.find((row) => row.careerId === other.id)?.status).toBe('open');
    expect(await db.select().from(injuries).where(eq(injuries.status, 'open'))).toHaveLength(1);
  });
});
