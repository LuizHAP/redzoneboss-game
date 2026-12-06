import { games, seasons } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import {
  createMatchEngineInstance,
  type MatchEngineOptions,
} from '@endzone/engine/matchEngine/matchEngine';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { simulateGame } from './simulateInstantGame';

vi.mock('@endzone/engine/matchEngine/matchEngine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@endzone/engine/matchEngine/matchEngine')>();
  return { ...actual, createMatchEngineInstance: vi.fn(actual.createMatchEngineInstance) };
});

let db: Database;
let gameId: string;

beforeAll(async () => {
  db = await createTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)))
    .limit(1);
  gameId = game!.id;
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('an instant game and the level of each team', () => {
  it('hands the engine a resolver, and the game completes and saves', async () => {
    const result = await simulateGame(db, gameId, { seed: 3 });

    const options = vi.mocked(createMatchEngineInstance).mock.calls[0]![3] as MatchEngineOptions;
    const resolve = options.aggressiveness!;
    const late = { quarter: 4, timeRemaining: 200 };
    expect(resolve({ team: 'home', scoreDiff: -10, ...late })).toBe('aggressive');
    expect(resolve({ team: 'home', scoreDiff: 10, ...late })).toBe('conservative');
    expect(resolve({ team: 'away', scoreDiff: -10, ...late })).toBe('aggressive');

    const [saved] = await db.select().from(games).where(eq(games.id, gameId));
    expect(saved!.status).toBe('completed');
    expect(`${saved!.homeScore}-${saved!.awayScore}`).toBe(
      `${result.finalScore.home}-${result.finalScore.away}`
    );
  });
});
