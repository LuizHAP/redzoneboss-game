import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getWatchGamePage } from './getWatchGamePage';

import { advanceWeek } from '@game/server/actions/season/advanceWeek';
import { watchRound } from '@game/server/actions/watch/watchRound';
import { watchRoundToEnd } from '@game/server/actions/watch/watchRoundToEnd';
import { watchTick } from '@game/server/actions/watch/watchTick';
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

const firstGame = async () =>
  (
    await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, WILD_CARD)))
      .limit(1)
  )[0]!.id;

describe("a watched game's page", () => {
  it('waits for the round to start before opening a game', async () => {
    await watchRound({ week: WILD_CARD });

    expect(await getWatchGamePage(player, await firstGame())).toBe('notStarted');
  }, 120_000);

  it('opens a half-watched game on its plays so far, read-only', async () => {
    await watchRound({ week: WILD_CARD });
    await watchTick({ week: WILD_CARD, until: 1800 });

    const page = await getWatchGamePage(player, await firstGame());

    expect(page).toMatchObject({ userTeamId: null, playoffRound: 'wild_card', simulateRest: true });
    if (page === null || page === 'notStarted') return;
    expect(page.initialization.liveGame?.plays.length).toBeGreaterThan(20);
    expect(page.initialization.liveGame?.nextSnap).toBe(page.initialization.liveGame?.plays.length);
    expect(page.initialization.finishedGame).toBeNull();
  }, 120_000);

  it('opens a finished game on its final, and changes nothing', async () => {
    await watchRound({ week: WILD_CARD });
    await watchRoundToEnd({ week: WILD_CARD });
    const gameId = await firstGame();
    const [before] = await db.select().from(games).where(eq(games.id, gameId));

    const page = await getWatchGamePage(player, gameId);

    expect(page).toMatchObject({
      initialization: {
        finishedGame: { homeScore: before!.homeScore, awayScore: before!.awayScore },
      },
    });
    const [after] = await db.select().from(games).where(eq(games.id, gameId));
    expect(after).toEqual(before);
  }, 120_000);

  it("refuses the player's own game", async () => {
    await watchRound({ week: WILD_CARD });
    const gameId = await firstGame();
    await db.update(games).set({ awayTeamId: TEAM }).where(eq(games.id, gameId));

    expect(await getWatchGamePage(player, gameId)).toBeNull();
  }, 120_000);
});
