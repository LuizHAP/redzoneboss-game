import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { BadRequestError, ConflictError } from '@endzone/league/errors/apiError';
import { CareerBusyError } from '@endzone/league/errors/careerBusyError';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ActionRefusal } from './actionRefusal';
import { playerAction } from './playerAction';

import { queryCountLogger } from '@game/server/telemetry/queryCount';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { inviteForTest } from '@game/server/testing/inviteForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signInForTest } from '@game/server/testing/testSession';

const PLAYER = '7a1c2b3a-0000-4000-8000-000000000002';
const schema = z.object({ amount: z.number().int() });

describe('a player action', () => {
  let db: Database;
  const change = vi.fn(async (player: { userId: string }, input: { amount: number }) => ({
    who: player.userId,
    amount: input.amount,
  }));

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await signUpForTest(db, PLAYER);
  });

  it('does the change for the verified player and refreshes the pages', async () => {
    signInForTest(PLAYER);

    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: true,
      data: { who: PLAYER, amount: 3 },
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('answers game_closed with the flag off, before anything else', async () => {
    signInForTest(PLAYER);
    closeGameForTest();

    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: false,
      error: 'game_closed',
    });
    expect(change).not.toHaveBeenCalled();
  });

  it('does the change for an invited player while the game is closed to the public', async () => {
    await inviteForTest(db, PLAYER);
    signInForTest(PLAYER);
    closeGameForTest();

    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: true,
      data: { who: PLAYER, amount: 3 },
    });
  });

  it('does the change for an admin while the game is closed to the public', async () => {
    await db.execute(sql`insert into public.admins (user_id) values (${PLAYER})`);
    signInForTest(PLAYER);
    closeGameForTest();

    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: true,
      data: { who: PLAYER, amount: 3 },
    });
  });

  it('answers game_closed without a session while the game is closed', async () => {
    closeGameForTest();

    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: false,
      error: 'game_closed',
    });
  });

  it('answers not_signed_in without a session', async () => {
    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect(change).not.toHaveBeenCalled();
  });

  it('refuses a dismissed coach with career_dismissed, unless the action allows it', async () => {
    const seeded = await openServerTestDatabase();
    const team = (await seeded.select({ id: teams.id }).from(teams).limit(1))[0]!.id;
    await signUpForTest(seeded, PLAYER, team);
    const player = await playerForTest(PLAYER);
    await dismissCareerForTest(seeded, {
      ...player,
      teamId: player.career!.teamId,
      career: player.career!,
    });
    change.mockClear();

    expect(await playerAction(schema, change)({ amount: 3 })).toEqual({
      ok: false,
      error: 'career_dismissed',
      message: 'You were dismissed: pick an offer first',
    });
    expect(change).not.toHaveBeenCalled();
    expect(
      await playerAction(schema, change, { allowDismissed: true })({ amount: 3 })
    ).toMatchObject({ ok: true });
  });

  describe('for a player whose career an admin is fast-forwarding', () => {
    beforeEach(async () => {
      const seeded = await openServerTestDatabase();
      const team = (await seeded.select({ id: teams.id }).from(teams).limit(1))[0]!.id;
      await signUpForTest(seeded, PLAYER, team);
      const career = (await readActiveCareer(seeded, PLAYER))!;
      const now = new Date();
      await takeMark(
        seeded,
        career.id,
        {
          adminUserId: PLAYER,
          target: { kind: 'superBowl' },
          fromYear: 2026,
          fromWeek: 1,
          startedAt: now.toISOString(),
          touchedAt: now.toISOString(),
        },
        now
      );
      change.mockClear();
      signInForTest(PLAYER);
    });

    it('answers career_busy as before', async () => {
      expect(await playerAction(schema, change)({ amount: 3 })).toMatchObject({
        ok: false,
        error: 'career_busy',
      });
      expect(change).not.toHaveBeenCalled();
    });

    it('does the change when the action allows a busy career', async () => {
      expect(await playerAction(schema, change, { allowBusy: true })({ amount: 3 })).toEqual({
        ok: true,
        data: { who: PLAYER, amount: 3 },
      });
    });

    it('still answers game_closed to a player neither invited nor admin', async () => {
      closeGameForTest();

      expect(await playerAction(schema, change, { allowBusy: true })({ amount: 3 })).toEqual({
        ok: false,
        error: 'game_closed',
      });
      expect(change).not.toHaveBeenCalled();
    });
  });

  it('answers invalid_input with the schema message when the input fails its schema', async () => {
    signInForTest(PLAYER);

    expect(await playerAction(schema, change)({ amount: 1.5 })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: expect.stringMatching(/int/i),
    });
    expect(change).not.toHaveBeenCalled();
  });

  it('answers career_busy when the change finds the career held by a fast-forward', async () => {
    signInForTest(PLAYER);

    const result = await playerAction(schema, async () => {
      throw new CareerBusyError();
    })({ amount: 3 });

    expect(result).toEqual({
      ok: false,
      error: 'career_busy',
      message: 'Your career is being updated, try again in a few minutes',
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('answers a refusal the change throws, and failed for anything else, refreshing nothing', async () => {
    signInForTest(PLAYER);
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const refused = playerAction(schema, async () => {
      throw new ActionRefusal('not_allowed');
    });
    const named = playerAction(schema, async () => {
      throw new ActionRefusal('invalid_input', 'That name is taken');
    });
    const broken = playerAction(schema, async () => {
      throw new Error('database down');
    });

    expect(await refused({ amount: 1 })).toEqual({ ok: false, error: 'not_allowed' });
    expect(
      await playerAction(schema, async () => {
        throw ConflictError('Week 3 is still being played');
      })({ amount: 1 })
    ).toEqual({ ok: false, error: 'not_allowed', message: 'Week 3 is still being played' });
    expect(
      await playerAction(schema, async () => {
        throw BadRequestError('week must be a positive integer');
      })({ amount: 1 })
    ).toEqual({ ok: false, error: 'invalid_input', message: 'week must be a positive integer' });
    expect(await named({ amount: 1 })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: 'That name is taken',
    });
    expect(await broken({ amount: 1 })).toEqual({ ok: false, error: 'failed' });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('logs its name, time, queries and outcome when it answers', async () => {
    const counted = await openServerTestDatabase({ seed: false, logger: queryCountLogger });
    await signUpForTest(counted, PLAYER);
    signInForTest(PLAYER);
    const lines = vi.spyOn(console, 'log').mockImplementation(() => {});

    await playerAction(schema, change, { name: 'testChange' })({ amount: 3 });
    await playerAction(schema, change, { name: 'testChange' })({ amount: 1.5 });

    const logged = lines.mock.calls
      .map(([line]) => String(line))
      .filter((line) => line.startsWith('[game-action] '))
      .map((line) => JSON.parse(line.slice('[game-action] '.length)) as Record<string, unknown>);
    expect(logged).toEqual([
      { action: 'testChange', ms: expect.any(Number), queries: expect.any(Number), outcome: 'ok' },
      {
        action: 'testChange',
        ms: expect.any(Number),
        queries: expect.any(Number),
        outcome: 'invalid_input',
      },
    ]);
    expect(logged[0]!.queries).toBeGreaterThan(0);
  });
});
