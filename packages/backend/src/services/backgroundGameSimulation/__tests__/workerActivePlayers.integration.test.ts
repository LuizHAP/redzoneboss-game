import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, players, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let gameId: string;

const BALL_CARRIERS = new Set(['QB', 'RB', 'FB', 'WR', 'TE']);

// A real roster runs 73 to 87 players, with injured reserve and practice squad among them. Here
// they come first and the ball carriers last, past the 53rd row.
async function crowdRoster(teamId: string): Promise<void> {
  const roster = (await db.select().from(players).where(eq(players.teamId, teamId))).sort(
    (a, b) => Number(BALL_CARRIERS.has(a.position)) - Number(BALL_CARRIERS.has(b.position))
  );
  await db.delete(players).where(eq(players.teamId, teamId));
  await db.insert(players).values(
    Array.from({ length: 30 }, (_, index) => ({
      ...roster[0]!,
      id: `${teamId}-benched-${index}`,
      firstName: 'Benched',
      lastName: `Player${index}`,
      position: roster[index % roster.length]!.position,
      status: index % 2 === 0 ? ('injured_reserve' as const) : ('practice_squad' as const),
      overallRating: 99,
    }))
  );
  for (const player of roster) await db.insert(players).values(player);
}

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  const game = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(1)
  )[0]!;
  gameId = game.id;
  await crowdRoster(game.homeTeamId);
  await crowdRoster(game.awayTeamId);
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

describe('a live game’s player names', () => {
  it('name every active player who makes a play, and no benched one', async () => {
    const named: (string | undefined)[] = [];
    for (let snap = 0; snap < 40; snap++) {
      const { play } = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
      const playedSnap =
        (play.playType === 'run' || play.playType === 'pass') && play.result !== 'penalty';
      if (playedSnap) named.push(play.playerName);
    }

    expect(named.length).toBeGreaterThan(10);
    expect(named.filter((name) => name === undefined)).toEqual([]);
    expect(named.filter((name) => name?.startsWith('Benched') === true)).toEqual([]);
  });
});
