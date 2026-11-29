import { games } from '@endzone/database/schema/games';
import { leagueNews, type LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../testing/accountForTest';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../career/startCareer';
import { fastForwardWeek } from '../fastForward/fastForwardWeek/fastForwardWeek';
import type { FastForwardStep } from '../fastForward/types';

let rows: LeagueNewsRow[];
let seasonGames: Array<typeof games.$inferSelect>;
let seasonId: string;
let completedWeek: number | null;

beforeAll(async () => {
  const db: Database = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000e1'),
    'team-kc'
  );
  seasonId = career.seasonId;
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  const steps: FastForwardStep[] = [];
  for (let n = 0; n < 30 && steps.at(-1)?.closed.kind !== 'offseason'; n++) {
    steps.push(await fastForwardWeek(db, career.id, facade));
  }
  rows = await db.select().from(leagueNews).where(eq(leagueNews.seasonId, seasonId));
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId));
  completedWeek = season!.currentWeek;
  seasonGames = await db.select().from(games).where(eq(games.seasonId, seasonId));
}, 600_000);

const margin = (game: (typeof seasonGames)[number]) => Math.abs(game.homeScore - game.awayScore);
const resultItems = () => rows.filter((row) => row.type === 'result');

describe('the news of a simulated season', () => {
  it('writes news, none of it twice and at most 12 items a week besides the coaching ones', () => {
    expect(rows.length).toBeGreaterThan(0);
    expect(new Set(rows.map((row) => row.dedupeKey)).size).toBe(rows.length);
    const perWeek = new Map<number, number>();
    for (const row of rows.filter((item) => item.type !== 'coaching'))
      perWeek.set(row.week, (perWeek.get(row.week) ?? 0) + 1);
    expect(Math.max(...perWeek.values())).toBeLessThanOrEqual(12);
  });

  it("states only numbers that are in the stored games of the item's week", () => {
    const byId = new Map(seasonGames.map((game) => [game.id, game]));
    for (const row of resultItems()) {
      const game = byId.get(row.gameId!)!;
      expect(game.week).toBe(row.week);
      expect(game.status).toBe('completed');
      const scores = [
        Math.max(game.homeScore, game.awayScore),
        Math.min(game.homeScore, game.awayScore),
      ];
      expect(row.title).toContain(`${scores[0]}-${scores[1]}`);
      expect([...(row.teamIds as string[])].sort()).toEqual(
        [game.homeTeamId, game.awayTeamId].sort()
      );
    }
    for (const row of rows.filter(
      (item) => item.type === 'performance' || item.type === 'record'
    )) {
      const value = row.dedupeKey.split(':').at(-1)!;
      expect(row.title).toContain(value);
      expect(byId.get(row.gameId!)!.week).toBe(row.week);
    }
  });

  it('gives every blowout, overtime win and one-point game its item unless its week is full', () => {
    const itemOf = new Set(resultItems().map((row) => row.gameId));
    const perWeek = (week: number) =>
      rows.filter((row) => row.week === week && row.type !== 'coaching').length;
    const noteworthy = seasonGames.filter(
      (game) =>
        game.status === 'completed' &&
        game.homeScore !== game.awayScore &&
        (margin(game) >= 28 || margin(game) === 1 || game.quarter > 4)
    );
    expect(noteworthy.length).toBeGreaterThan(0);
    for (const game of noteworthy) {
      expect(itemOf.has(game.id) || perWeek(game.week) === 12).toBe(true);
    }
  });

  // 285 games: NFL blowouts of 28+ are 3-5% (about 10), overtime about 5% (about 14), one-point
  // games 4-5% (about 13). The bands are wide on purpose, the simulation is random.
  it('keeps the kinds of result inside the NFL bands', () => {
    const played = seasonGames.filter((game) => game.status === 'completed');
    const count = (test: (game: (typeof played)[number]) => boolean) => played.filter(test).length;
    expect(count((game) => margin(game) >= 28)).toBeGreaterThanOrEqual(1);
    expect(count((game) => margin(game) >= 28)).toBeLessThanOrEqual(45);
    expect(count((game) => game.quarter > 4)).toBeGreaterThanOrEqual(1);
    expect(count((game) => game.quarter > 4)).toBeLessThanOrEqual(45);
    expect(count((game) => margin(game) === 1)).toBeGreaterThanOrEqual(1);
    expect(count((game) => margin(game) === 1)).toBeLessThanOrEqual(45);
    expect(resultItems().length).toBeLessThanOrEqual(played.length);
  });

  it('closes the regular season with the division titles and the two top seeds', () => {
    const playoffs = rows.filter((row) => row.type === 'playoffs');
    expect(playoffs.filter((row) => row.importance === 3)).toHaveLength(2);
    expect(playoffs.length).toBeLessThanOrEqual(10);
    expect(playoffs.length).toBeGreaterThanOrEqual(2);
  });

  it('leaves the finished season at a week past every week of its news', () => {
    expect(completedWeek).toBeGreaterThan(Math.max(...seasonGames.map((game) => game.week)));
    expect(completedWeek).toBeGreaterThan(Math.max(...rows.map((row) => row.week)));
  });
});
