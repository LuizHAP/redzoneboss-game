import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getCurrentSeason } from './getCurrentSeason';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the current season', () => {
  it('is at the first week whose games are not all played, whatever the season row says', async () => {
    const db = await openServerTestDatabase();
    const [season] = await db.select().from(seasons);
    await db.update(seasons).set({ currentWeek: 9 }).where(eq(seasons.id, season!.id));
    await db.update(games).set({ status: 'completed' }).where(eq(games.week, 1));

    expect(await getCurrentSeason(season!.id)).toMatchObject({ id: season!.id, currentWeek: 2 });
  });

  it('is none for a season that does not exist', async () => {
    await openServerTestDatabase();

    expect(await getCurrentSeason('no-such-season')).toBeNull();
  });
});
