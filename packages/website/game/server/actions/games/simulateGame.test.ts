import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { simulateGame } from './simulateGame';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { signOutForTest } from '@game/server/testing/testSession';

describe('simulating a game of the week', () => {
  let db: Database;
  let gameId: string;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    const [game] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)))
      .limit(1);
    gameId = game!.id;
  });

  it('plays it out instantly and saves the final', async () => {
    const result = await simulateGame({ gameId });

    const [saved] = await db.select().from(games).where(eq(games.id, gameId));
    expect(result).toEqual({
      ok: true,
      data: { homeScore: saved!.homeScore, awayScore: saved!.awayScore },
    });
    expect(saved!.status).toBe('completed');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('fails for a game already played, and leaves it as it was', async () => {
    await simulateGame({ gameId });
    const [before] = await db.select().from(games).where(eq(games.id, gameId));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await simulateGame({ gameId })).toEqual({ ok: false, error: 'failed' });
    expect((await db.select().from(games).where(eq(games.id, gameId)))[0]).toEqual(before);
  });

  it("refuses a game of another player's career, and leaves it as it was", async () => {
    const other = await careerForTest(db, player.teamId);
    const [theirs] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, other.seasonId), eq(games.week, 1)))
      .limit(1);

    expect(await simulateGame({ gameId: theirs!.id })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect((await db.select().from(games).where(eq(games.id, theirs!.id)))[0]).toEqual(theirs);
  });

  it('refuses without a session', async () => {
    signOutForTest();

    expect(await simulateGame({ gameId })).toEqual({ ok: false, error: 'not_signed_in' });
    expect((await db.select().from(games).where(eq(games.id, gameId)))[0]!.status).toBe(
      'scheduled'
    );
  });
});
