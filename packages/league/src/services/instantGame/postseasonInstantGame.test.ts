import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import * as matchEngine from '@endzone/engine/matchEngine/matchEngine';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { simulateGameQuick } from './simulateInstantGame';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

vi.mock('@endzone/engine/matchEngine/matchEngine', { spy: true });

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
});

async function firstGameOfWeek(week: number) {
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)))
    .limit(1);
  return game!;
}

describe('an instant game in the playoffs', () => {
  it('plays postseason overtime for a playoff game and regular overtime otherwise', async () => {
    const regular = await firstGameOfWeek(1);
    const playoff = {
      ...regular,
      id: 'playoff-game',
      week: 18,
      playoffRound: 'wild_card' as const,
    };
    await db.insert(games).values(playoff);

    await simulateGameQuick(db, regular.id, 7);
    await simulateGameQuick(db, playoff.id, 7);

    const options = vi.mocked(matchEngine.createMatchEngineInstance).mock.calls.map((c) => c[3]);
    expect(options.map((o) => o?.isPostseason)).toEqual([false, true]);
  }, 60_000);
});
