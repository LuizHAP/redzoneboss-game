import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { and, eq, lte } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { readCurrentWeek } from './readCurrentWeek';
import { findCurrentWeek } from '../../domains/season/findCurrentWeek/findCurrentWeek';

const SEASON = 'season-2026';

describe('readCurrentWeek', () => {
  it('answers what findCurrentWeek answers over the same games', async () => {
    const db = await createTestDatabase();
    const expected = async () =>
      findCurrentWeek(
        await db
          .select({ week: games.week, status: games.status })
          .from(games)
          .where(eq(games.seasonId, SEASON))
      );

    expect(await readCurrentWeek(db, SEASON)).toBe(await expected());
    await db
      .update(games)
      .set({ status: 'completed' })
      .where(and(eq(games.seasonId, SEASON), lte(games.week, 3)));
    expect(await readCurrentWeek(db, SEASON)).toBe(4);
    expect(await readCurrentWeek(db, SEASON)).toBe(await expected());
    await db.update(games).set({ status: 'completed' }).where(eq(games.seasonId, SEASON));
    expect(await readCurrentWeek(db, SEASON)).toBe(await expected());
    expect(await readCurrentWeek(db, 'no-season')).toBe(1);
  });
});
