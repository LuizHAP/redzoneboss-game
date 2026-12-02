import { careers } from '@endzone/database/schema/careers';
import { games, plays } from '@endzone/database/schema/games';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { startCareer } from '@endzone/league/services/career/startCareer';
import type { ActiveCareer } from '@endzone/league/services/career/types';
import { readMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { FAST_FORWARD_LAPSE_MS } from '@endzone/league/services/fastForward/types';
import { and, count, eq, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { cancelFastForward } from './cancelFastForward';
import { fastForwardStep } from './fastForwardStep';
import { startFastForward } from './startFastForward';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const failure = vi.hoisted(() => ({ next: false, afterKickoff: false }));
vi.mock('@endzone/league/services/fastForward/fastForwardWeek/fastForwardWeek', async () => {
  const actual = await vi.importActual<
    typeof import('@endzone/league/services/fastForward/fastForwardWeek/fastForwardWeek')
  >('@endzone/league/services/fastForward/fastForwardWeek/fastForwardWeek');
  return {
    fastForwardWeek: (...args: Parameters<typeof actual.fastForwardWeek>) => {
      if (failure.next) {
        failure.next = false;
        return Promise.reject(new Error('The engine stopped'));
      }
      if (failure.afterKickoff) {
        failure.afterKickoff = false;
        const [db, careerId, facade] = args;
        return (async () => {
          const { careerPosition, teamGameOfWeek } = await vi.importActual<
            typeof import('@endzone/league/services/fastForward/fastForwardWeek/careerPosition')
          >('@endzone/league/services/fastForward/fastForwardWeek/careerPosition');
          const at = await careerPosition(db, careerId);
          const game = await teamGameOfWeek(db, at.seasonId, at.teamId, at.week);
          await facade.executeLiveOpeningKickoff(game!.id, 'away');
          throw new Error('The engine stopped mid-game');
        })();
      }
      return actual.fastForwardWeek(...args);
    },
  };
});

const ADMIN = '7a1c2b3a-0000-4000-8000-0000000096a1';
const OTHER_ADMIN = '7a1c2b3a-0000-4000-8000-0000000096a2';
const PLAYER = '7a1c2b3a-0000-4000-8000-0000000096b1';
const LONG = 120_000;

let db: Database;
let own: ActiveCareer;
let theirs: ActiveCareer;

beforeEach(async () => {
  db = await openServerTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  await adminForTest(db, ADMIN);
  await adminForTest(db, OTHER_ADMIN);
  await signUpForTest(db, PLAYER, 'team-buf');
  await startCareer(db, ADMIN, 'team-kc');
  own = (await readActiveCareer(db, ADMIN))!;
  theirs = (await readActiveCareer(db, PLAYER))!;
  signInForTest(ADMIN);
});

const runEvents = () =>
  serverEventsForTest('admin_career_fast_forwarded').map((one) => one.properties);

describe('starting a fast-forward', () => {
  it('starts on an admin-owned career and marks it', async () => {
    const started = await startFastForward({ careerId: own.id, target: { kind: 'week', week: 2 } });

    expect(started).toMatchObject({ ok: true, data: { year: 2026, week: 1 } });
    expect((await readMark(db, own.id))?.adminUserId).toBe(ADMIN);
  });

  it("asks for the owner's username on a player's career, and starts once it is typed", async () => {
    const target = { kind: 'superBowl' } as const;
    const refused = await startFastForward({ careerId: theirs.id, target });
    const [owner] = await db.select().from(careers).where(eq(careers.id, theirs.id));

    expect(refused).toMatchObject({ ok: false, error: 'confirm_owner' });
    expect(await readMark(db, theirs.id)).toBeNull();
    const [user] = await db.select().from(users).where(eq(users.id, owner!.userId!));
    expect(
      await startFastForward({ careerId: theirs.id, target, confirmOwner: user!.username })
    ).toMatchObject({ ok: true });
  });

  it('refuses a target the career already passed', async () => {
    const refused = await startFastForward({ careerId: own.id, target: { kind: 'week', week: 0 } });

    expect(refused).toMatchObject({ ok: false, error: 'invalid_input' });
  });

  it('refuses a second admin while the first one runs', async () => {
    await startFastForward({ careerId: own.id, target: { kind: 'superBowl' } });
    signInForTest(OTHER_ADMIN);

    const second = await startFastForward({ careerId: own.id, target: { kind: 'superBowl' } });

    expect(second).toMatchObject({ ok: false, error: 'not_allowed' });
    expect((await readMark(db, own.id))?.adminUserId).toBe(ADMIN);
  });

  it('takes over an abandoned run, recording it as abandoned', async () => {
    await startFastForward({ careerId: own.id, target: { kind: 'superBowl' } });
    const stale = new Date(Date.now() - FAST_FORWARD_LAPSE_MS - 1000).toISOString();
    const mark = await readMark(db, own.id);
    await db
      .update(careers)
      .set({ fastForward: { ...mark, touchedAt: stale } })
      .where(eq(careers.id, own.id));
    signInForTest(OTHER_ADMIN);

    expect(
      await startFastForward({ careerId: own.id, target: { kind: 'week', week: 3 } })
    ).toMatchObject({ ok: true });
    expect(runEvents()).toEqual([
      expect.objectContaining({ career_id: own.id, outcome: 'abandoned', target: 'super_bowl' }),
    ]);
    expect(serverEventsForTest('admin_career_fast_forwarded')[0]?.person).toMatchObject({
      authUserId: ADMIN,
      admin: true,
    });
  });

  it('is not found for a player who is not an admin', async () => {
    signInForTest(PLAYER);

    expect(
      await startFastForward({ careerId: theirs.id, target: { kind: 'superBowl' } })
    ).toMatchObject({ ok: false, error: 'not_found' });
  });
});

describe('a fast-forward step', () => {
  it(
    'closes one real week at a time and ends the run at the target',
    async () => {
      await startFastForward({ careerId: own.id, target: { kind: 'week', week: 2 } });

      const first = await fastForwardStep({ careerId: own.id });
      expect(first).toMatchObject({
        ok: true,
        data: { closed: { kind: 'week', week: 1 }, position: { week: 2 }, done: false },
      });
      expect(await readMark(db, own.id)).not.toBeNull();
      expect(runEvents()).toEqual([]);

      const second = await fastForwardStep({ careerId: own.id });
      expect(second).toMatchObject({ ok: true, data: { position: { week: 3 }, done: true } });
      expect(await readMark(db, own.id)).toBeNull();
      expect(runEvents()).toEqual([
        {
          career_id: own.id,
          team_id: 'team-kc',
          owner_is_admin: true,
          target: 'week',
          target_week: 2,
          outcome: 'reached',
          from_year: 2026,
          from_week: 1,
          to_year: 2026,
          to_week: 3,
          scenario: null,
          steered_games: null,
          attempts: null,
        },
      ]);

      const teamGames = await db
        .select()
        .from(games)
        .where(
          and(
            eq(games.seasonId, own.seasonId),
            or(eq(games.homeTeamId, 'team-kc'), eq(games.awayTeamId, 'team-kc'))
          )
        );
      for (const game of teamGames.filter((one) => one.week <= 2)) {
        const [row] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, game.id));
        expect(row?.n).toBeGreaterThan(100);
      }
    },
    LONG
  );

  it('refuses a step when the run is not this admin’s', async () => {
    await startFastForward({ careerId: own.id, target: { kind: 'superBowl' } });
    signInForTest(OTHER_ADMIN);

    expect(await fastForwardStep({ careerId: own.id })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  });

  it(
    'stops at a failed week, leaving the career at its last closed week, free, and a new run continues',
    async () => {
      await startFastForward({ careerId: own.id, target: { kind: 'week', week: 3 } });
      await fastForwardStep({ careerId: own.id });
      failure.next = true;

      const failed = await fastForwardStep({ careerId: own.id });

      expect(failed).toEqual({
        ok: false,
        error: 'not_allowed',
        message: 'A semana 2 de 2026 falhou: The engine stopped',
      });
      expect(await readMark(db, own.id)).toBeNull();
      expect((await readActiveCareer(db, ADMIN))?.fastForwarding).toBeUndefined();
      const weekTwo = await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, own.seasonId), eq(games.week, 2)));
      expect(weekTwo.every((game) => game.status === 'scheduled')).toBe(true);
      expect(runEvents()).toEqual([
        expect.objectContaining({ outcome: 'failed', from_week: 1, to_week: 2 }),
      ]);

      expect(
        await startFastForward({ careerId: own.id, target: { kind: 'week', week: 3 } })
      ).toMatchObject({ ok: true, data: { week: 2 } });
      expect(await fastForwardStep({ careerId: own.id })).toMatchObject({
        ok: true,
        data: { closed: { kind: 'week', week: 2 }, done: false },
      });
    },
    LONG
  );

  it(
    'plays out the team game a failed week left half-played, so the owner finds none in progress',
    async () => {
      await startFastForward({ careerId: own.id, target: { kind: 'week', week: 3 } });
      failure.afterKickoff = true;

      expect(await fastForwardStep({ careerId: own.id })).toMatchObject({ ok: false });

      const weekOne = await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, own.seasonId), eq(games.week, 1)));
      const teamGame = weekOne.find(
        (game) => game.homeTeamId === 'team-kc' || game.awayTeamId === 'team-kc'
      )!;
      expect(teamGame.status).toBe('completed');
      expect(await readMark(db, own.id)).toBeNull();
      expect(
        await startFastForward({ careerId: own.id, target: { kind: 'week', week: 3 } })
      ).toMatchObject({ ok: true, data: { week: 1 } });
      expect(await fastForwardStep({ careerId: own.id })).toMatchObject({
        ok: true,
        data: { closed: { kind: 'week', week: 1 } },
      });
    },
    LONG
  );

  it('is cancelled by its admin, freeing the career and recording it', async () => {
    await startFastForward({ careerId: own.id, target: { kind: 'superBowl' } });

    expect(await cancelFastForward({ careerId: own.id })).toMatchObject({ ok: true });
    expect(await readMark(db, own.id)).toBeNull();
    expect(runEvents()).toEqual([expect.objectContaining({ outcome: 'cancelled' })]);
  });
});
