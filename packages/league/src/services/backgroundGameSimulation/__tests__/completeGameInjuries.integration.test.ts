import { games, injuries } from '@endzone/database/schema/schema';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import {
  careerForInjuries,
  gameOfWeek,
  injuryForTest,
} from '@endzone/league/testing/injuriesForTest';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { createWorker } from '../workerUtils';

type Completer = {
  completeGame(worker: unknown, score: { home: number; away: number }): Promise<void>;
};

describe('completing a game without a sink', () => {
  it('finalizes the game and saves its injuries together, or neither', async () => {
    const db = await initTestDatabase();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { career, playerIds } = await careerForInjuries(db);
    const game = await gameOfWeek(db, career.seasonId, 1);
    const facade = backgroundGameSimulation.getInstance() as unknown as Completer;
    const worker = createWorker(game.id, 'team-gb', 'team-cin', career.seasonId, 1);

    worker.injuries = [injuryForTest(playerIds[0]!, { name: 'bogus' as never })];
    await facade.completeGame(worker, { home: 21, away: 14 });
    const [broken] = await db.select().from(games).where(eq(games.id, game.id));
    expect(broken!.status).not.toBe('completed');
    expect(await db.select().from(injuries)).toEqual([]);

    worker.injuries = [injuryForTest(playerIds[0]!)];
    await facade.completeGame(worker, { home: 21, away: 14 });
    const [done] = await db.select().from(games).where(eq(games.id, game.id));
    expect(done!.status).toBe('completed');
    expect(await db.select().from(injuries)).toHaveLength(1);
  });
});
