import { games, plays, teamGameStats } from '@endzone/database/schema/games';
import { liveGames } from '@endzone/database/schema/liveGames';
import { playerStats } from '@endzone/database/schema/playerStats';
import { teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, count, eq, sum } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FinalScore } from './types';
import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../testing/accountForTest';
import { startCareer } from '../../career/startCareer';
import type { ActiveCareer } from '../../career/types';
import { autoCompleteDraft } from '../../draft/autoCompleteDraft';
import { readyForWeekOne } from '../../draft/readyForWeekOne';
import { teamGameOfWeek } from '../../fastForward/fastForwardWeek/careerPosition';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { PlayExecutionService } from '../playExecutionService';

const LONG = 120_000;
const TEAM = 'team-kc';

let db: Database;
let career: ActiveCareer;
let facade: BackgroundGameSimulationFacade;
let gameId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000116a1'),
    TEAM
  );
  facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  await db.transaction((tx) => autoCompleteDraft(tx, career.id, career.seasonId));
  await readyForWeekOne(db, career.seasonId);
  gameId = (await teamGameOfWeek(db, career.seasonId, TEAM, 1))!.id;
  await facade.executeLiveOpeningKickoff(gameId, 'away');
});

async function attempt(seedVariation: number, keep: boolean): Promise<FinalScore> {
  let score: FinalScore | undefined;
  const result = await facade.finishLiveGame(gameId, {
    seedVariation,
    keep: (_tx, finalScore) => {
      score = finalScore;
      return Promise.resolve(keep);
    },
  });
  expect(result.kept).toBe(keep);
  return score!;
}

async function footprint() {
  const [game] = await db.select().from(games).where(eq(games.id, gameId));
  const [playRows] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, gameId));
  const [boxRows] = await db
    .select({ n: count() })
    .from(teamGameStats)
    .where(eq(teamGameStats.gameId, gameId));
  const records = await db
    .select()
    .from(teamStats)
    .where(eq(teamStats.seasonId, career.seasonId))
    .orderBy(asc(teamStats.teamId));
  const [stats] = await db
    .select({ n: count(), yards: sum(playerStats.passingYards) })
    .from(playerStats)
    .where(eq(playerStats.seasonId, career.seasonId));
  const week = await db
    .select({ id: games.id, status: games.status })
    .from(games)
    .where(and(eq(games.seasonId, career.seasonId), eq(games.week, 1)))
    .orderBy(asc(games.id));
  return {
    status: game!.status,
    score: [game!.homeScore, game!.awayScore],
    plays: playRows!.n,
    box: boxRows!.n,
    records: records.map(({ updatedAt: _u, ...row }) => row),
    stats,
    week,
  };
}

describe('a steered finish of a kicked-off game', () => {
  it(
    'leaves no trace when the attempt is not kept',
    async () => {
      const before = await footprint();

      await attempt(1, false);

      const after = await footprint();
      expect(after).toEqual(before);
      expect(after.status).toBe('in_progress');
      expect(after.box).toBe(0);
    },
    LONG
  );

  it(
    'plays the same game twice from the same variation, and keeps the variation once kept',
    async () => {
      const first = await attempt(2, false);
      const second = await attempt(2, false);
      const kept = await attempt(2, true);

      expect(second).toEqual(first);
      expect(kept).toEqual(first);
      const [game] = await db.select().from(games).where(eq(games.id, gameId));
      expect(game).toMatchObject({
        status: 'completed',
        homeScore: first.home,
        awayScore: first.away,
      });
      const [live] = await db.select().from(liveGames).where(eq(liveGames.gameId, gameId));
      expect(live!.situation).toMatchObject({ seedVariation: 2 });
    },
    LONG
  );

  it(
    "plays variation 0 as the game a plain finish plays, with today's seed",
    async () => {
      const zero = await attempt(0, false);

      await facade.finishLiveGame(gameId);

      const [game] = await db.select().from(games).where(eq(games.id, gameId));
      expect([game!.homeScore, game!.awayScore]).toEqual([zero.home, zero.away]);
      const [live] = await db.select().from(liveGames).where(eq(liveGames.gameId, gameId));
      expect(live!.situation).not.toHaveProperty('seedVariation');
    },
    LONG
  );

  it(
    'ends some other variation with another score',
    async () => {
      const zero = await attempt(0, false);
      const others: FinalScore[] = [];
      for (let variation = 1; variation <= 10; variation++) {
        others.push(await attempt(variation, false));
      }

      expect(others.some((score) => score.home !== zero.home || score.away !== zero.away)).toBe(
        true
      );
    },
    LONG
  );
});
