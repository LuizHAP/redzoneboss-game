import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadHubSnapshot } from './hubSnapshotService';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

describe('loadHubSnapshot game details', () => {
  it('gives every game of the week a kickoff and its home stadium', async () => {
    const hub = await loadHubSnapshot(db, 'team-cin');

    expect(hub!.weekGames).toHaveLength(16);
    expect(hub!.weekGames.every((game) => /^\d{4}-\d{2}-\d{2}$/.test(game.kickoff.date))).toBe(
      true
    );
    expect(hub!.weekGames.every((game) => game.kickoff.time.length > 0)).toBe(true);
    expect(hub!.weekGames.every((game) => game.matchup.stadium !== null)).toBe(true);
    expect(hub!.weekGames.every((game) => game.live === null)).toBe(true);
  });

  it("tags the Bengals' division games with AFC North and no other", async () => {
    const hub = await loadHubSnapshot(db, 'team-cin');

    const rivals = new Set(['team-bal', 'team-cle', 'team-pit']);
    const games = [...hub!.upcoming, ...hub!.results];
    expect(games.length).toBeGreaterThan(0);
    for (const game of games) {
      const opponent = game.home.team.id === 'team-cin' ? game.away.team.id : game.home.team.id;
      expect(game.matchup.division).toBe(rivals.has(opponent) ? 'AFC North' : null);
    }
  });

  it('shows the quarter and clock the worker stored for a game in progress', async () => {
    const before = await loadHubSnapshot(db, 'team-cin');
    const target = before!.weekGames[0]!;
    await db
      .update(games)
      .set({ status: 'in_progress', quarter: 3, timeRemaining: '9:30' })
      .where(eq(games.id, target.id));

    const after = await loadHubSnapshot(db, 'team-cin');

    const live = after!.weekGames.filter((game) => game.live !== null);
    expect(live.map((game) => [game.id, game.live])).toEqual([
      [target.id, { quarter: 3, clock: '9:30' }],
    ]);
  });
});
