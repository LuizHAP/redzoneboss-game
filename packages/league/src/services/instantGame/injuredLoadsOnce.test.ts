import { games } from '@endzone/database/schema/schema';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { and, eq, or } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { simulateGame } from './simulateInstantGame';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { loadHubSnapshot } from '../hub/hubSnapshotService';

const READS = /from "injuries"/;

describe('reading the open injuries', () => {
  it('reads them once for both teams of a game and once for both sides of the Central', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const queries = new QueryCounter();
    const db = await createTestDatabase({ logger: queries });
    const career = await careerSeasonForTest(db, 'team-gb');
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

    queries.reset();
    await loadHubSnapshot(db, 'team-gb', career.seasonId);
    expect(queries.count(READS)).toBe(1);

    queries.reset();
    await simulateGame(db, game!.id, { seed: 3 });
    expect(queries.count(READS)).toBe(1);
  });
});
