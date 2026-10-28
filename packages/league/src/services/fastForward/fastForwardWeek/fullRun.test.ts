import { games, plays } from '@endzone/database/schema/games';
import { playerStats } from '@endzone/database/schema/playerStats';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, count, eq, or } from 'drizzle-orm';
import { expect, it, vi } from 'vitest';

import { fastForwardWeek } from './fastForwardWeek';
import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../testing/accountForTest';
import { BackgroundGameSimulationFacade } from '../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../../career/startCareer';
import type { FastForwardStep } from '../types';

const TEAM = 'team-kc';

async function teamRecord(db: Database, seasonId: string) {
  const [row] = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, TEAM)));
  return row!;
}

it('takes a career from week 1 to week 1 of the next season, one real week per step', async () => {
  const db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000d1'),
    TEAM
  );
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );

  const steps: FastForwardStep[] = [];
  for (let n = 0; n < 30 && steps.at(-1)?.closed.kind !== 'offseason'; n++) {
    steps.push(await fastForwardWeek(db, career.id, facade));
  }
  console.info(
    `[fast-forward] full run: ${steps.length} steps, slowest ${Math.max(...steps.map((s) => s.ms))} ms`
  );

  const [first] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  expect(first?.status).toBe('completed');
  expect(steps.at(-1)?.position).toMatchObject({ year: 2027, week: 1, stage: 'regular' });

  // Every game the team played was played out snap by snap and counted in its record.
  const teamGames = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, career.seasonId),
        or(eq(games.homeTeamId, TEAM), eq(games.awayTeamId, TEAM))
      )
    );
  expect(teamGames.every((game) => game.status === 'completed')).toBe(true);
  for (const game of teamGames) {
    const [row] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, game.id));
    expect(row?.n).toBeGreaterThan(100);
  }
  const regular = teamGames.filter((game) => game.playoffRound === null);
  const record = await teamRecord(db, career.seasonId);
  expect(record.wins + record.losses + record.ties).toBe(regular.length);
  const pointsFor = regular.reduce(
    (sum, game) => sum + ((game.homeTeamId === TEAM ? game.homeScore : game.awayScore) ?? 0),
    0
  );
  expect(record.pointsFor).toBe(pointsFor);
  const champions = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, career.seasonId), eq(teamStats.playoffFinish, 'champion')));
  expect(champions).toHaveLength(1);

  const [stats] = await db
    .select({ n: count() })
    .from(playerStats)
    .where(eq(playerStats.seasonId, career.seasonId));
  expect(stats?.n).toBeGreaterThan(0);
}, 300_000);
