import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { startNextSeason } from './startNextSeason';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('starting the next season', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  const careerSeasons = () =>
    db.select().from(seasons).where(eq(seasons.careerId, player.career.id));

  it('is refused while the season is still being played', async () => {
    expect(await startNextSeason()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'The season is not over yet',
    });
    expect(await careerSeasons()).toHaveLength(1);
    expect(serverEventsForTest('season_started')).toEqual([]);
  });

  it('runs the offseason and opens the next year once the season is complete', async () => {
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));

    const result = await startNextSeason();

    expect(result).toMatchObject({ ok: true, data: { year: 2027 } });
    const [next] = await db
      .select()
      .from(seasons)
      .where(and(eq(seasons.careerId, player.career.id), eq(seasons.year, 2027)));
    expect(next).toMatchObject({ status: 'regular', currentWeek: 1 });
    expect(serverEventsForTest('season_started')).toEqual([
      {
        person: player,
        event: 'season_started',
        properties: { year: 2027, season_number: 2 },
      },
    ]);
  }, 120_000);
});
