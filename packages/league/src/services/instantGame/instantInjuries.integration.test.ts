import { games, injuries } from '@endzone/database/schema/schema';
import { and, eq, or } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { simulateGame } from './simulateInstantGame';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { initTestDatabase } from '../../testing/testDatabase';

vi.mock('@endzone/engine/injuries/injuryConstants', async (original) => ({
  ...(await original<typeof import('@endzone/engine/injuries/injuryConstants')>()),
  INJURY_RATE_PER_WEIGHT: 0.004,
}));

async function firstGame(db: Awaited<ReturnType<typeof initTestDatabase>>, seasonId: string) {
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
    .limit(1);
  return game!;
}

describe('an instant game and injuries', () => {
  it('saves the engine injuries of a career game, the same for the same seed', async () => {
    const db = await initTestDatabase();
    const career = await careerSeasonForTest(db);
    const [game] = await db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, career.seasonId),
          eq(games.week, 1),
          or(eq(games.homeTeamId, 'team-gb'), eq(games.awayTeamId, 'team-gb'))
        )
      );

    const result = await simulateGame(db, game!.id, { seed: 5 });

    const rows = await db.select().from(injuries).where(eq(injuries.gameId, game!.id));
    expect(result.injuries!.length).toBeGreaterThan(3);
    expect(rows.map((row) => row.playerId).sort()).toEqual(
      result.injuries!.map((injury) => injury.playerId).sort()
    );

    const other = await initTestDatabase();
    const again = await careerSeasonForTest(other);
    const [twin] = await other
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, again.seasonId),
          eq(games.week, 1),
          eq(games.homeTeamId, game!.homeTeamId)
        )
      );
    await other.update(games).set({ id: 'twin' }).where(eq(games.id, twin!.id));
    const replay = await simulateGame(other, 'twin', { seed: 5 });
    expect(replay.injuries).toEqual(result.injuries);
  });

  it('draws none for a game of the base season', async () => {
    const db = await initTestDatabase();
    const { rows } = (await db.execute(
      `select id from seasons where career_id is null limit 1` as never
    )) as unknown as { rows: Array<{ id: string }> };
    const game = await firstGame(db, rows[0]!.id);

    const result = await simulateGame(db, game.id, { seed: 5 });

    expect(result.injuries).toBeUndefined();
    expect(await db.select().from(injuries)).toEqual([]);
  });
});
