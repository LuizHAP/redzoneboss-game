import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSeason } from './createSeason';
import { generatePlayoffs } from './generatePlayoffs';

import type { TeamPlayer } from '@game/server/session/types';
import { makeAdminForTest } from '@game/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the Central's development tools", () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await makeAdminForTest(db, player.userId);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const gamesOf = (seasonId: string) => db.select().from(games).where(eq(games.seasonId, seasonId));

  it("answer the career's own season, which it began with, and start no other", async () => {
    const seasonsBefore = await db.select().from(seasons);

    expect(await createSeason()).toEqual({ ok: true, data: { seasonId: player.career.seasonId } });
    expect(await db.select().from(seasons)).toEqual(seasonsBefore);
  });

  it('are refused for a player who is not an admin, and change nothing', async () => {
    await db.execute(sql`delete from public.admins`);
    const before = await gamesOf(player.career.seasonId);

    expect(await createSeason()).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(await generatePlayoffs({ seasonId: player.career.seasonId })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(await gamesOf(player.career.seasonId)).toEqual(before);
  });

  it('are refused in production even for an admin, and change nothing', async () => {
    const before = await gamesOf(player.career.seasonId);
    vi.stubEnv('NODE_ENV', 'production');

    expect(await createSeason()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Starting a season is a development tool',
    });
    expect(await generatePlayoffs({ seasonId: player.career.seasonId })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Generating the playoffs is a development tool',
    });
    expect(await gamesOf(player.career.seasonId)).toEqual(before);
  });
});
