import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, lte, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readWatchState } from './readWatchState';
import { watchRound } from './watchRound';
import { watchSnap } from './watchSnap';

import { advanceWeek } from '@game/server/actions/season/advanceWeek';
import type { TeamPlayer } from '@game/server/session/types';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const OUT_OF_THE_PLAYOFFS = '7a1c2b3a-0000-4000-8000-0000000000d1';
const TEAM = 'team-gb';

let db: Database;
let player: TeamPlayer;
let WILD_CARD: number;

// Every regular-season game ends 24-17 for the home side, but Green Bay loses all of its own, so it
// misses the playoffs.
beforeEach(async () => {
  db = await openServerTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  await signUpForTest(db, OUT_OF_THE_PLAYOFFS, TEAM);
  const signedIn = await playerForTest(OUT_OF_THE_PLAYOFFS);
  const career = signedIn.career!;
  player = { ...signedIn, teamId: career.teamId, career };
  const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  const lastWeek = season!.totalWeeks;
  const regular = and(eq(games.seasonId, career.seasonId), lte(games.week, lastWeek));
  await db.update(games).set({ status: 'completed', homeScore: 24, awayScore: 17 }).where(regular);
  await db
    .update(games)
    .set({ homeScore: 0, awayScore: 30 })
    .where(and(regular, eq(games.homeTeamId, TEAM)));
  await db
    .update(games)
    .set({ homeScore: 30, awayScore: 0 })
    .where(and(regular, eq(games.awayTeamId, TEAM)));
  await advanceWeek({ week: lastWeek });
  WILD_CARD = lastWeek + 1;
});

const roundGameIds = async () =>
  (
    await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, WILD_CARD)))
  ).map((game) => game.id);

describe('watching one game of the round', () => {
  it("plays its next snap in the live broadcast's shape, then refuses the same snap again", async () => {
    await watchRound({ week: WILD_CARD });
    const [gameId] = await roundGameIds();
    const opened = await readWatchState({ gameId: gameId! });
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;

    const snapped = await watchSnap({ gameId: gameId!, snap: opened.data.nextSnap });
    const again = await watchSnap({ gameId: gameId!, snap: opened.data.nextSnap });

    expect(snapped).toMatchObject({
      ok: true,
      data: { play: { quarter: 1 }, gameState: { isCompleted: false }, replayed: false },
    });
    expect(again).toMatchObject({
      ok: false,
      error: 'stale_snap',
      currentSnap: expect.any(Number),
    });
  }, 120_000);

  // Playoff weeks repeat every season, so a past season's game can share the round's week.
  it("refuses a playoff game from an earlier season of the player's career", async () => {
    await watchRound({ week: WILD_CARD });
    const [gameId] = await roundGameIds();
    const earlier = '0d000000-0000-4000-8000-00000000e417';
    await db.execute(sql`insert into seasons (id, year, name, status, current_week, total_weeks, career_id)
      select ${earlier}, year - 1, name, 'completed', current_week, total_weeks, career_id
      from seasons where id = ${player.career.seasonId}`);
    await db.update(games).set({ seasonId: earlier }).where(eq(games.id, gameId!));

    expect(await watchSnap({ gameId: gameId!, snap: 0 })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  }, 120_000);

  it("refuses the player's own game and a game of another week", async () => {
    await watchRound({ week: WILD_CARD });
    const [first] = await roundGameIds();
    await db.update(games).set({ awayTeamId: TEAM }).where(eq(games.id, first!));
    const [regular] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 3)))
      .limit(1);

    expect(await watchSnap({ gameId: first!, snap: 0 })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(await watchSnap({ gameId: regular!.id, snap: 0 })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  }, 120_000);
});
