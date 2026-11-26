import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { chooseTeam } from './chooseTeam';
import { leaveTeam } from './leaveTeam';

import { makeAdminForTest } from '@game/server/testing/adminForTest';
import { signInForTest } from '@game/server/testing/testSession';
import { PLAYER_A, PLAYER_B, twoPlayersForTest } from '@game/server/testing/twoPlayersForTest';

describe('leaving the team', () => {
  let db: Database;
  let teamIds: string[];

  beforeEach(async () => {
    ({ db, teamIds } = await twoPlayersForTest());
    await makeAdminForTest(db, PLAYER_A);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is refused in production, keeping the career', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    signInForTest(PLAYER_A);
    const career = await readActiveCareer(db, PLAYER_A);

    expect(await leaveTeam()).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(await readActiveCareer(db, PLAYER_A)).toEqual(career);
  });

  it('is refused for a player who is not an admin, keeping the career', async () => {
    signInForTest(PLAYER_B);
    const career = await readActiveCareer(db, PLAYER_B);

    expect(await leaveTeam()).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(await readActiveCareer(db, PLAYER_B)).toEqual(career);
  });

  it("archives only the signed-in player's career, with its data", async () => {
    signInForTest(PLAYER_A);
    const career = (await readActiveCareer(db, PLAYER_A))!;
    const careerOfB = await readActiveCareer(db, PLAYER_B);

    expect(await leaveTeam()).toEqual({ ok: true, data: null });

    expect(await readActiveCareer(db, PLAYER_A)).toBeNull();
    const [row] = await db.select().from(careers).where(eq(careers.id, career.id));
    expect(row?.status).toBe('ended');
    expect(
      (await db.select().from(games).where(eq(games.seasonId, career.seasonId))).length
    ).toBeGreaterThan(0);
    expect(await readActiveCareer(db, PLAYER_B)).toEqual(careerOfB);
  });

  it('lets the player choose a franchise again, which starts a new career at week 1', async () => {
    signInForTest(PLAYER_A);
    const first = (await readActiveCareer(db, PLAYER_A))!;
    await leaveTeam();

    expect(await chooseTeam({ teamId: teamIds[3]! })).toMatchObject({ ok: true });

    const second = await readActiveCareer(db, PLAYER_A);
    expect(second).toMatchObject({ teamId: teamIds[3] });
    expect(second?.id).not.toBe(first.id);
  });

  it('refuses without a session and changes nothing', async () => {
    const career = await readActiveCareer(db, PLAYER_A);

    expect(await leaveTeam()).toEqual({ ok: false, error: 'not_signed_in' });
    expect(await readActiveCareer(db, PLAYER_A)).toEqual(career);
  });
});
