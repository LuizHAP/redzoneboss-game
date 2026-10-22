import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { endCareer } from './endCareer';
import { readActiveCareer } from './readActiveCareer';
import { startCareer } from './startCareer';
import { accountForTest } from '../../testing/accountForTest';

const USER = '5c1a0000-0000-4000-8000-000000000002';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
});

describe('endCareer', () => {
  it('archives the career with every row it owns, and it is no longer the active one', async () => {
    const career = await startCareer(db, USER, 'team-cin');
    const gamesBefore = await db.select().from(games).where(eq(games.seasonId, career.seasonId));

    expect(await endCareer(db, career.id)).toBe(true);

    const [row] = await db.select().from(careers).where(eq(careers.id, career.id));
    expect(row?.status).toBe('ended');
    expect(row?.endedAt).not.toBeNull();
    expect(await db.select().from(games).where(eq(games.seasonId, career.seasonId))).toHaveLength(
      gamesBefore.length
    );
    expect(
      (await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, career.id))).length
    ).toBeGreaterThan(0);
    expect(await readActiveCareer(db, USER)).toBeNull();
  });

  it('lets the player start a new career afterwards', async () => {
    const first = await startCareer(db, USER, 'team-cin');
    await endCareer(db, first.id);

    const second = await startCareer(db, USER, 'team-buf');

    expect(await readActiveCareer(db, USER)).toEqual(second);
    expect(second.seasonId).not.toBe(first.seasonId);
    expect(await endCareer(db, first.id)).toBe(false);
  });
});
