import { careers } from '@endzone/database/schema/careers';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { CareerLimitReachedError } from './careerLimitReachedError';
import { chooseCareerTeam } from './chooseCareerTeam';
import { readActiveCareer } from './readActiveCareer';
import { accountForTest } from '../../testing/accountForTest';
import { countRowsForTest } from '../../testing/countRowsForTest';

const USER = '5c1a0000-0000-4000-8000-000000000041';
const HOUR = 60 * 60 * 1000;

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
});

async function seedEndedCareers(count: number, now: Date): Promise<void> {
  await db.insert(careers).values(
    Array.from({ length: count }, (_, i) => {
      const at = new Date(now.getTime() - (10 - i) * HOUR).toISOString();
      return {
        id: `career-ended-${i}`,
        userId: USER,
        teamId: 'team-buf',
        status: 'ended' as const,
        startedAt: at,
        endedAt: at,
      };
    })
  );
}

describe('chooseCareerTeam', () => {
  it('refuses a new team past the account limit, writes nothing and keeps the active career', async () => {
    const active = await chooseCareerTeam(db, USER, 'team-cin');
    const now = new Date(Date.now() + 60 * 1000);
    await seedEndedCareers(4, now);
    const before = await countRowsForTest(db);

    await expect(
      chooseCareerTeam(db, USER, 'team-kc', { limited: true, now })
    ).rejects.toBeInstanceOf(CareerLimitReachedError);

    const after = await countRowsForTest(db);
    expect(after.careers).toBe(before.careers);
    expect(after.career_players).toBe(before.career_players);
    expect(await readActiveCareer(db, USER)).toEqual(active);
  });

  it('returns the active career for its own team, whatever the limit', async () => {
    const active = await chooseCareerTeam(db, USER, 'team-cin');
    const now = new Date(Date.now() + 60 * 1000);
    await seedEndedCareers(4, now);

    expect(await chooseCareerTeam(db, USER, 'team-cin', { limited: true, now })).toEqual(active);
  });

  it('starts a career as before when called without options', async () => {
    await seedEndedCareers(5, new Date());

    const career = await chooseCareerTeam(db, USER, 'team-kc');

    expect(await readActiveCareer(db, USER)).toEqual(career);
  });
});
