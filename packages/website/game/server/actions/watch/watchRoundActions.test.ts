import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { watchRound } from './watchRound';
import { watchRoundToEnd } from './watchRoundToEnd';
import { watchTick } from './watchTick';

import { advanceWeek } from '@game/server/actions/season/advanceWeek';
import type { TeamPlayer } from '@game/server/session/types';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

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

describe('watching a playoff round', () => {
  it('opens the round at kickoff and counts the watch', async () => {
    const opened = await watchRound({ week: WILD_CARD });

    expect(opened).toMatchObject({ ok: true, data: { kind: 'round', round: { week: WILD_CARD } } });
    expect(serverEventsForTest('playoff_watch_opened')).toEqual([
      {
        person: player,
        event: 'playoff_watch_opened',
        properties: { view: 'round', playoff_round: 'wild_card', game_id: null, joined: 'kickoff' },
      },
    ]);
  }, 120_000);

  it('refuses a week that is not the round being played', async () => {
    expect(await watchRound({ week: WILD_CARD + 1 })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(await watchTick({ week: 9, until: 60 })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('refuses a team that plays the round', async () => {
    const [game] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, WILD_CARD)))
      .limit(1);
    await db.update(games).set({ awayTeamId: TEAM }).where(eq(games.id, game!.id));

    expect(await watchRound({ week: WILD_CARD })).toMatchObject({
      ok: false,
      error: 'not_allowed',
      message: 'Your team plays this round',
    });
  });

  it('refuses a team that won its game of the round, which the card offers no watch', async () => {
    const [game] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, WILD_CARD)))
      .limit(1);
    await db
      .update(games)
      .set({ homeTeamId: TEAM, status: 'completed', homeScore: 30, awayScore: 3 })
      .where(eq(games.id, game!.id));

    expect(await watchRound({ week: WILD_CARD })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('moves the round on tick by tick and counts the end it reaches once', async () => {
    await watchRound({ week: WILD_CARD });

    const first = await watchTick({ week: WILD_CARD, until: 900 });
    const toEnd = await watchTick({ week: WILD_CARD, until: 10_000 });
    await watchTick({ week: WILD_CARD, until: 10_000 });

    expect(first).toMatchObject({ ok: true, data: { complete: false } });
    expect(toEnd).toMatchObject({ ok: true, data: { complete: true } });
    expect(serverEventsForTest('playoff_watch_ended')).toEqual([
      {
        person: player,
        event: 'playoff_watch_ended',
        properties: {
          view: 'round',
          playoff_round: 'wild_card',
          game_id: null,
          ended_by: 'watched',
        },
      },
    ]);
  }, 120_000);

  it('skips to the end of the round and says so', async () => {
    await watchRound({ week: WILD_CARD });

    expect(await watchRoundToEnd({ week: WILD_CARD })).toMatchObject({
      ok: true,
      data: { complete: true },
    });
    expect(serverEventsForTest('playoff_watch_ended')).toMatchObject([
      { properties: { ended_by: 'skipped_to_end' } },
    ]);
  }, 120_000);

  it('opens the next round after the last one ended, reporting the advance', async () => {
    await watchRound({ week: WILD_CARD });
    await watchRoundToEnd({ week: WILD_CARD });

    expect(await watchRound({ week: WILD_CARD })).toMatchObject({
      ok: true,
      data: { kind: 'round', round: { week: WILD_CARD + 1, playoffRound: 'divisional' } },
    });
    expect(serverEventsForTest('week_advanced')).toContainEqual({
      person: player,
      event: 'week_advanced',
      properties: { week: WILD_CARD + 1, via: 'watch', playoff: true, out_of_playoffs: true },
    });
  }, 180_000);
});
