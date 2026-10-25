import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceWeek } from './advanceWeek';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('advancing the week', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  const weekOf = async (seasonId: string) =>
    (await db.select().from(seasons).where(eq(seasons.id, seasonId)))[0]!.currentWeek;

  it('refuses while a game of the week is not over, saying how many', async () => {
    const result = await advanceWeek({ week: 1 });

    expect(result).toEqual({
      ok: false,
      error: 'not_allowed',
      message: expect.stringMatching(/^Cannot advance past week 1: 16 game\(s\)/),
    });
    expect(await weekOf(player.career.seasonId)).toBe(1);
    expect(serverEventsForTest('week_advanced')).toEqual([]);
  });

  it("moves the career's season to the next week once every game of it is over, and no other", async () => {
    const other = await careerForTest(db, player.teamId);
    for (const seasonId of [player.career.seasonId, other.seasonId]) {
      await db
        .update(games)
        .set({ status: 'completed' })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    }

    expect(await advanceWeek({ week: 1 })).toEqual({ ok: true, data: { currentWeek: 2 } });
    expect(await weekOf(player.career.seasonId)).toBe(2);
    expect(await weekOf(other.seasonId)).toBe(1);
    expect(await weekOf('season-2026')).toBe(1);
    expect(serverEventsForTest('week_advanced')).toEqual([
      { person: player, event: 'week_advanced', properties: { week: 2 } },
    ]);
  });

  it('refuses a week that is not a week', async () => {
    expect(await advanceWeek({ week: 0 })).toMatchObject({ ok: false, error: 'invalid_input' });
  });
});
