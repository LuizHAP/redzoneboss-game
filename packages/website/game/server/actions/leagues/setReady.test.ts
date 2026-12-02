import { leagueSeats } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { setReady } from './setReady';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const A = '7a1c2b3a-0000-4000-8000-0000000000f7';
const B = '7a1c2b3a-0000-4000-8000-0000000000f8';

describe('marking ready', () => {
  let db: Database;
  let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
    await signUpForTest(db, B);
    world = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
  });

  const press = (patch: { ready?: boolean; confirmPlay?: boolean; week?: number } = {}) =>
    setReady({ groupId: world.groupId, week: 1, ready: true, ...patch });

  it('asks for the confirmation first, as an ok result that changes nothing', async () => {
    signInForTest(A);

    expect(await press()).toEqual({
      ok: true,
      data: { needsConfirmation: true, againstHuman: false },
    });
    expect(serverEventsForTest('league_ready_set')).toEqual([]);
    expect(await db.select().from(leagueSeats)).toMatchObject([
      { readyWeek: null },
      { readyWeek: null },
    ]);
  });

  it('sends league_ready_set with game_played false after the AI played, and no close yet', async () => {
    const person = await playerForTest(A);

    expect(await press({ confirmPlay: true })).toEqual({
      ok: true,
      data: { ready: true, closed: false },
    });
    expect(serverEventsForTest('league_ready_set')).toEqual([
      {
        person,
        event: 'league_ready_set',
        properties: { group_id: world.groupId, week: 1, ready: true, game_played: false },
      },
    ]);
    expect(serverEventsForTest('league_week_closed')).toEqual([]);
  });

  it('sends league_week_closed once, from the request that closed the week, with the player', async () => {
    await playerForTest(A);
    await press({ confirmPlay: true });
    const person = await playerForTest(B);

    expect(await press({ confirmPlay: true })).toEqual({
      ok: true,
      data: { ready: true, closed: true },
    });

    expect(serverEventsForTest('league_week_closed')).toEqual([
      {
        person,
        event: 'league_week_closed',
        properties: {
          group_id: world.groupId,
          week: 1,
          via: 'all_ready',
          humans: 2,
          humans_ready: 2,
          ai_played: 0,
        },
      },
    ]);
  });

  it('answers week_closed, with its text, for a week that already closed', async () => {
    await playerForTest(A);
    await db.execute(sql`update seasons set current_week = 2 where id = ${world.seasonId}`);

    expect(await press({ confirmPlay: true })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage('week_closed'),
      code: 'week_closed',
    });
  });

  it('clears the flag with "Desfazer"', async () => {
    await playerForTest(A);
    await press({ confirmPlay: true });

    expect(await press({ ready: false })).toEqual({
      ok: true,
      data: { ready: false, closed: false },
    });
    expect(
      serverEventsForTest('league_ready_set').map(
        (event) => (event.properties as { ready: boolean }).ready
      )
    ).toEqual([true, false]);
  });
});
