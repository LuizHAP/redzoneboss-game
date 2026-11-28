import { careers } from '@endzone/database/schema/careers';
import { games, plays } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, count, eq, isNull, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fastForwardWeek } from './fastForwardWeek';
import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../testing/accountForTest';
import { recordsForTest } from '../../../testing/careerSeasonForTest';
import { BackgroundGameSimulationFacade } from '../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../../career/startCareer';
import type { ActiveCareer } from '../../career/types';
import { startPlayoffs } from '../../season/stages/startPlayoffs';

const LONG = 120_000;
const TEAM = 'team-kc';

let db: Database;
let career: ActiveCareer;
let facade: BackgroundGameSimulationFacade;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000c1'),
    TEAM
  );
  facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
});

async function weekGames(week: number, seasonId = career.seasonId) {
  return db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
}

async function playoffTeam(seed: number | null): Promise<string> {
  const [row] = await db
    .select({ teamId: teamStats.teamId })
    .from(teamStats)
    .innerJoin(teams, eq(teams.id, teamStats.teamId))
    .where(
      and(
        eq(teamStats.seasonId, career.seasonId),
        eq(teams.conference, 'AFC'),
        seed === null ? isNull(teamStats.playoffSeed) : eq(teamStats.playoffSeed, seed)
      )
    )
    .limit(1);
  return row!.teamId;
}

async function playsOf(gameId: string): Promise<number> {
  const [row] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, gameId));
  return row?.n ?? 0;
}

describe('one fast-forward step', () => {
  it(
    "plays the team's game with its whole play-by-play, the week's other games, and closes the week",
    async () => {
      const step = await fastForwardWeek(db, career.id, facade);

      console.info(`[fast-forward] regular week with the team's game: ${step.ms} ms`);
      expect(step.closed).toMatchObject({ kind: 'week', week: 1, team: { kind: 'played' } });
      expect(step.position).toMatchObject({ year: 2026, week: 2, stage: 'regular' });
      const week = await weekGames(1);
      expect(week.every((game) => game.status === 'completed')).toBe(true);
      const own = week.find((game) => game.homeTeamId === TEAM || game.awayTeamId === TEAM)!;
      expect(step.closed).toMatchObject({ team: { gameId: own.id } });
      expect(await playsOf(own.id)).toBeGreaterThan(100);
      expect(step.dismissal).toBeNull();
    },
    LONG
  );

  it(
    "leaves the week open while the team's game is still being attempted",
    async () => {
      const step = await fastForwardWeek(db, career.id, facade, {
        playTeamGame: () => Promise.resolve('pending'),
      });

      expect(step.closed).toEqual({ kind: 'pending', week: 1 });
      expect(step.position).toMatchObject({ year: 2026, week: 1, stage: 'regular' });
      const own = (await weekGames(1)).find(
        (game) => game.homeTeamId === TEAM || game.awayTeamId === TEAM
      )!;
      expect(own.status).toBe('in_progress');
    },
    LONG
  );

  it(
    'closes a bye week after playing every other game of it',
    async () => {
      // The migrated 2026 schedule has no bye; the next season's NFL schedule gives each team one.
      await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, career.seasonId));
      const { position } = await fastForwardWeek(db, career.id, facade);
      const season = await db
        .select({ week: games.week, home: games.homeTeamId, away: games.awayTeamId })
        .from(games)
        .where(eq(games.seasonId, position.seasonId));
      const teamWeeks = new Set(
        season.filter((game) => game.home === TEAM || game.away === TEAM).map((game) => game.week)
      );
      const bye = [...new Set(season.map((game) => game.week))].find((w) => !teamWeeks.has(w));
      expect(bye).toBeDefined();
      await db.update(seasons).set({ currentWeek: bye! }).where(eq(seasons.id, position.seasonId));

      const step = await fastForwardWeek(db, career.id, facade);

      console.info(`[fast-forward] bye week: ${step.ms} ms`);
      expect(step.closed).toEqual({ kind: 'week', week: bye!, team: { kind: 'bye' } });
      expect(step.position.week).toBe(bye! + 1);
      const week = await weekGames(bye!, position.seasonId);
      expect(week.length).toBeGreaterThan(0);
      expect(week.every((game) => game.status === 'completed')).toBe(true);
    },
    LONG
  );

  it(
    "calls the top seed's Wild Card week a bye and an unseeded team's week out of the playoffs",
    async () => {
      await recordsForTest(db, career.seasonId);
      await startPlayoffs(db, career.seasonId);
      const topSeed = await playoffTeam(1);
      const unseeded = await playoffTeam(null);
      await db.update(careers).set({ teamId: topSeed }).where(eq(careers.id, career.id));

      const wildCard = await fastForwardWeek(db, career.id, facade);

      expect(wildCard.position.stage).toBe('playoffs');
      expect(wildCard.closed).toMatchObject({ kind: 'week', team: { kind: 'bye' } });

      await db.update(careers).set({ teamId: unseeded }).where(eq(careers.id, career.id));
      const divisional = await fastForwardWeek(db, career.id, facade);

      expect(divisional.closed).toMatchObject({ kind: 'week', team: { kind: 'out' } });
    },
    LONG
  );

  it(
    'runs the offseason when the season is over, standing at week 1 of the next year',
    async () => {
      await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, career.seasonId));

      const step = await fastForwardWeek(db, career.id, facade);

      console.info(`[fast-forward] offseason: ${step.ms} ms`);
      expect(step.closed).toEqual({ kind: 'offseason' });
      expect(step.position).toMatchObject({ year: 2027, week: 1, stage: 'regular' });
      expect(step.position.seasonId).not.toBe(career.seasonId);
      const [next] = await db
        .select({ n: count() })
        .from(games)
        .where(and(eq(games.seasonId, step.position.seasonId), ne(games.status, 'completed')));
      expect(next?.n).toBeGreaterThan(0);
    },
    LONG
  );
});
