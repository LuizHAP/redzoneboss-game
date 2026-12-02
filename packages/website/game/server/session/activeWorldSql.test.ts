import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { startedLeagueForTest, leagueForTest } from '@endzone/league/testing/leagueForTest';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { verifyPlayer } from './verifyPlayer';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));

const A = '7a1c2b3a-0000-4000-8000-0000000000a1';
const B = '7a1c2b3a-0000-4000-8000-0000000000a2';
const C = '7a1c2b3a-0000-4000-8000-0000000000a3';

describe('the verified player in a friends league', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  async function league(playing = true) {
    await signUpForTest(db, A, 'team-gb');
    await signUpForTest(db, B);
    const started = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-kc' },
        { userId: B, teamId: 'team-sf' },
      ],
    });
    if (!playing)
      await db.execute(sql`update league_seats set playing = false where user_id = ${A}`);
    return started;
  }

  it('plays the league world with the seat club when the member plays it', async () => {
    const world = await league();
    signInForTest(A);

    const player = await verifyPlayer();

    expect(player).toMatchObject({ teamId: 'team-kc' });
    expect(player?.career).toEqual({
      id: world.careerId,
      teamId: 'team-kc',
      seasonId: world.seasonId,
      league: { id: world.leagueId, groupId: world.groupId, deadlineAt: expect.any(String) },
    });
  });

  it('gives each member their own club in the one world', async () => {
    const world = await league();
    signInForTest(B);

    expect((await verifyPlayer())?.career).toMatchObject({
      id: world.careerId,
      teamId: 'team-sf',
    });
  });

  it('returns the solo career exactly as before when the member is not playing the league', async () => {
    await league(false);
    signInForTest(A);

    expect((await verifyPlayer())?.career).toEqual(await readActiveCareer(db, A));
  });

  it('returns the solo career for a lobby league', async () => {
    await signUpForTest(db, A, 'team-gb');
    await leagueForTest(db, { ownerId: A, seats: [{ userId: A, teamId: 'team-kc' }] });
    signInForTest(A);

    expect((await verifyPlayer())?.career).toEqual(await readActiveCareer(db, A));
  });

  it('gives a league member with no solo career the world', async () => {
    const world = await league();
    signInForTest(B);

    expect((await verifyPlayer())?.career?.id).toBe(world.careerId);
  });

  it('hides a solo fast-forward and dismissal while the league is played', async () => {
    const world = await league();
    const solo = (await readActiveCareer(db, A))!;
    await db.execute(sql`
      insert into career_dismissals (id, career_id, season_id, team_id, week, reason, owner, fans, locker_room, job_score)
      values ('dis-1', ${solo.id}, ${solo.seasonId}, 'team-gb', 1, 'losing_streak', 10, 10, 10, 10)`);
    const now = new Date();
    await takeMark(
      db,
      solo.id,
      {
        adminUserId: A,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );
    signInForTest(A);

    const career = (await verifyPlayer())?.career;
    expect(career?.id).toBe(world.careerId);
    expect(career).not.toHaveProperty('fastForwarding');
    expect(career).not.toHaveProperty('dismissed');
  });

  it("never shows another account's world", async () => {
    await league();
    await signUpForTest(db, C, 'team-dal');
    signInForTest(C);

    expect((await verifyPlayer())?.career).toEqual(await readActiveCareer(db, C));
  });

  it('keeps the world of a complete league', async () => {
    const world = await league();
    await db.execute(sql`update leagues set status = 'complete' where id = ${world.leagueId}`);
    signInForTest(A);

    expect((await verifyPlayer())?.career?.id).toBe(world.careerId);
  });
});
