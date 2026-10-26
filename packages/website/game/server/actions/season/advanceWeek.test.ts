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

    expect(await advanceWeek({ week: 1 })).toEqual({
      ok: true,
      data: { currentWeek: 2, transition: null },
    });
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

  it('starts the playoffs when the last regular-season week closes', async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.seasonId, player.career.seasonId));

    expect(await advanceWeek({ week: 17 })).toEqual({
      ok: true,
      data: { currentWeek: 18, transition: 'playoffs_started' },
    });
    expect(serverEventsForTest('playoffs_started')).toEqual([
      {
        person: player,
        event: 'playoffs_started',
        properties: {
          year: 2026,
          seed: expect.toSatisfy((seed) => seed === null || (seed >= 1 && seed <= 7)),
        },
      },
    ]);
    expect(serverEventsForTest('season_completed')).toEqual([]);
  });

  it('sends the champion and the team finish when the Super Bowl ends the season', async () => {
    const seasonId = player.career.seasonId;
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.seasonId, seasonId));
    await advanceWeek({ week: 17 });
    for (const week of [18, 19, 20, 21]) {
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 27, awayScore: 20 })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
      await advanceWeek({ week });
    }

    expect(serverEventsForTest('season_completed')).toEqual([
      {
        person: player,
        event: 'season_completed',
        properties: {
          year: 2026,
          champion_team: expect.stringMatching(/^[A-Z]{2,3}$/),
          finish: expect.stringMatching(
            /^(champion|super_bowl|conference|divisional|wild_card|missed)$/
          ),
        },
      },
    ]);
  });

  it('refuses a season that is over', async () => {
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));

    expect(await advanceWeek({ week: 22 })).toMatchObject({ ok: false, error: 'not_allowed' });
  });
});
