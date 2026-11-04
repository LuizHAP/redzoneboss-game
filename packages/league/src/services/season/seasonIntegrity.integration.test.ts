/**
 * Season integrity: plays two weeks through every simulation path and checks that the
 * games, the standings, the scores and the player stats all agree with each other.
 *
 *  - Week 1: the user's game played live to the end, the other 15 in the background
 *    following its clock, then the post-game flow (save, finish the week, advance).
 *  - Week 2: the whole week simulated instantly (CPU vs CPU).
 */
import {
  games,
  players,
  playerStats,
  plays,
  seasons,
  teamGameStats,
  teamStats,
} from '@endzone/database/schema/schema';
import { StandingsCalculatorService } from '@endzone/league/domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '@endzone/league/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@endzone/league/repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { finalizeGame } from '@endzone/league/services/gameFinalization/gameFinalization';
import { simulateGame } from '@endzone/league/services/instantGame/simulateInstantGame';
import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq, inArray } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;
type Game = typeof games.$inferSelect;

const OFFENSE = ['QB', 'RB', 'FB', 'WR', 'TE'];
const DEFENSE = ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'];

async function playLiveGameToTheEnd(gameId: string): Promise<void> {
  let down = 1;
  let yardLine = 25;
  for (let play = 0; play < 400; play++) {
    const call4th = yardLine >= 65 ? 'field_goal' : 'punt';
    const playType = down === 4 ? call4th : play % 2 === 0 ? 'pass' : 'run';
    try {
      const live = await backgroundGameSimulation.executeLivePlay(
        gameId,
        playType,
        down === 4 ? call4th : undefined
      );
      if (live.gameState.isCompleted) return;
      down = live.nextDown.down;
      yardLine = live.nextDown.yardLine;
    } catch (error) {
      if ((error as Error).message === 'Game is over') return;
      throw error;
    }
  }
  throw new Error('The live game never ended');
}

describe('season integrity across live, background and instant games', () => {
  let db: Db;
  let seasonId: string;
  let played: Game[];

  beforeAll(async () => {
    db = await initTestDatabase();
    seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!
      .id;

    const weekOne = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    const userGame = weekOne[0]!;
    await playLiveGameToTheEnd(userGame.id);
    await finalizeGame(userGame.id, undefined, db);
    await advanceSeasonWeek(db, {});

    const weekTwo = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 2), eq(games.status, 'scheduled')));
    for (const game of weekTwo) {
      await simulateGame(db, game.id, {
        config: { enableDetailedLogging: false, simulationSpeed: 'instant' },
      });
    }
    await advanceSeasonWeek(db, {});

    played = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), inArray(games.week, [1, 2])));
  }, 120_000);

  describe('games', () => {
    it('completes every game of both weeks', () => {
      expect(played).toHaveLength(32);
      expect(played.filter((game) => game.status !== 'completed')).toEqual([]);
    });

    it('ends every game with possible football scores', () => {
      for (const game of played) {
        for (const score of [game.homeScore, game.awayScore]) {
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).not.toBe(1);
          expect(score).toBeLessThanOrEqual(70);
        }
      }
    });

    it('ends every game in the 4th quarter or in overtime', () => {
      for (const game of played) {
        expect([4, 5]).toContain(game.quarter);
      }
    });

    it('moves the season on to week 3', async () => {
      const season = (await db.select().from(seasons).where(eq(seasons.id, seasonId)))[0]!;
      expect(season.currentWeek).toBe(3);
    });
  });

  describe('standings', () => {
    function recordsFromGames() {
      const records = new Map<
        string,
        { wins: number; losses: number; ties: number; pointsFor: number; pointsAgainst: number }
      >();
      const add = (teamId: string, scored: number, allowed: number) => {
        const r = records.get(teamId) ?? {
          wins: 0,
          losses: 0,
          ties: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        };
        r.pointsFor += scored;
        r.pointsAgainst += allowed;
        if (scored > allowed) r.wins++;
        else if (scored < allowed) r.losses++;
        else r.ties++;
        records.set(teamId, r);
      };
      for (const game of played) {
        add(game.homeTeamId, game.homeScore, game.awayScore);
        add(game.awayTeamId, game.awayScore, game.homeScore);
      }
      return records;
    }

    it('records every team exactly as its games ended', async () => {
      const expected = recordsFromGames();
      const stored = await db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId));

      expect(stored).toHaveLength(32);
      for (const row of stored) {
        expect(
          {
            wins: row.wins,
            losses: row.losses,
            ties: row.ties,
            pointsFor: row.pointsFor,
            pointsAgainst: row.pointsAgainst,
          },
          row.teamId
        ).toEqual(expected.get(row.teamId));
      }
    });

    it('serves the same records through the standings calculation', async () => {
      const expected = recordsFromGames();
      const service = new StandingsCalculatorService(
        new DrizzleTeamRepository(db),
        new DrizzleSeasonRepository(db),
        new DrizzleGameRepository(db)
      );
      const served = (
        await Promise.all(
          (['AFC', 'NFC'] as const).flatMap((conference) =>
            (['North', 'South', 'East', 'West'] as const).map((division) =>
              service.calculateDivisionStandings(seasonId, conference, division)
            )
          )
        )
      )
        .flat()
        .map((standing) => ({ ...standing, teamId: standing.team.id }));

      expect(served).toHaveLength(32);
      for (const team of served) {
        expect(
          {
            wins: team.wins,
            losses: team.losses,
            ties: team.ties,
            pointsFor: team.pointsFor,
            pointsAgainst: team.pointsAgainst,
          },
          String(team.teamId)
        ).toEqual(expected.get(String(team.teamId)));
      }
    });
  });

  describe('scores and box scores', () => {
    it('keeps a box score for both teams of every game', async () => {
      const boxes = await db
        .select()
        .from(teamGameStats)
        .where(
          inArray(
            teamGameStats.gameId,
            played.map((game) => game.id)
          )
        );
      for (const game of played) {
        const teams = boxes.filter((box) => box.gameId === game.id).map((box) => box.teamId);
        expect(teams.sort(), game.id).toEqual([game.awayTeamId, game.homeTeamId].sort());
      }
    });

    it('explains every score with its touchdowns and field goals', async () => {
      const boxes = await db
        .select()
        .from(teamGameStats)
        .where(
          inArray(
            teamGameStats.gameId,
            played.map((game) => game.id)
          )
        );
      for (const box of boxes) {
        const game = played.find((g) => g.id === box.gameId)!;
        const points = box.teamId === game.homeTeamId ? game.homeScore : game.awayScore;
        const touchdowns =
          (box.passingTouchdowns ?? 0) + (box.rushingTouchdowns ?? 0) + (box.returnTouchdowns ?? 0);
        const fromScores = 6 * touchdowns + 3 * (box.fieldGoalsMade ?? 0);
        // What is left is extra points, two-point tries and safeties.
        expect(points - fromScores, `${box.teamId} in ${box.gameId}`).toBeGreaterThanOrEqual(0);
        expect(points - fromScores, `${box.teamId} in ${box.gameId}`).toBeLessThanOrEqual(
          2 * touchdowns + 4
        );
      }
    });
  });

  describe('penalties', () => {
    async function boxScores() {
      return db
        .select()
        .from(teamGameStats)
        .where(
          inArray(
            teamGameStats.gameId,
            played.map((game) => game.id)
          )
        );
    }

    it('charges every penalty of a live or background game to one of its teams', async () => {
      const boxes = await boxScores();
      for (const game of played.filter((g) => g.week === 1)) {
        const flags = await db
          .select()
          .from(plays)
          .where(and(eq(plays.gameId, game.id), eq(plays.result, 'penalty')));
        const charged = boxes
          .filter((box) => box.gameId === game.id)
          .reduce((sum, box) => sum + (box.penalties ?? 0), 0);
        expect(charged, game.id).toBe(flags.length);
      }
    });

    it('flags about as many penalties as an NFL game (~12)', async () => {
      const boxes = await boxScores();
      const perGame = boxes.reduce((sum, box) => sum + (box.penalties ?? 0), 0) / played.length;
      expect(perGame).toBeGreaterThanOrEqual(7);
      expect(perGame).toBeLessThanOrEqual(17);
    });
  });

  describe('player stats', () => {
    async function seasonLines() {
      return db
        .select({ stats: playerStats, position: players.position, teamId: players.teamId })
        .from(playerStats)
        .innerJoin(players, eq(players.id, playerStats.playerId))
        .where(eq(playerStats.seasonId, seasonId));
    }

    it('adds up to each team box score', async () => {
      const lines = await seasonLines();
      const boxes = await db
        .select()
        .from(teamGameStats)
        .where(
          inArray(
            teamGameStats.gameId,
            played.map((game) => game.id)
          )
        );
      const teamIds = [...new Set(boxes.map((box) => box.teamId))];

      for (const teamId of teamIds) {
        const team = lines.filter((line) => line.teamId === teamId).map((line) => line.stats);
        const box = boxes.filter((b) => b.teamId === teamId);
        const sum = <T>(rows: T[], pick: (row: T) => number | null) =>
          rows.reduce((total, row) => total + (pick(row) ?? 0), 0);

        expect(
          {
            passingYards: sum(team, (s) => s.passingYards),
            rushingYards: sum(team, (s) => s.rushingYards),
            passingTouchdowns: sum(team, (s) => s.passingTouchdowns),
            rushingTouchdowns: sum(team, (s) => s.rushingTouchdowns),
          },
          teamId
        ).toEqual({
          passingYards: sum(box, (b) => b.passingYards),
          rushingYards: sum(box, (b) => b.rushingYards),
          passingTouchdowns: sum(box, (b) => b.passingTouchdowns),
          rushingTouchdowns: sum(box, (b) => b.rushingTouchdowns),
        });
      }
    });

    it('catches every pass a team completes', async () => {
      const lines = await seasonLines();
      for (const teamId of new Set(lines.map((line) => line.teamId))) {
        const team = lines.filter((line) => line.teamId === teamId).map((line) => line.stats);
        const total = (pick: (s: (typeof team)[number]) => number | null) =>
          team.reduce((sum, s) => sum + (pick(s) ?? 0), 0);
        expect(
          total((s) => s.receivingYards),
          String(teamId)
        ).toBe(total((s) => s.passingYards));
        expect(
          total((s) => s.receptions),
          String(teamId)
        ).toBe(total((s) => s.completions));
        expect(
          total((s) => s.receivingTouchdowns),
          String(teamId)
        ).toBe(total((s) => s.passingTouchdowns));
      }
    });

    it('credits each stat to a player of the right position', async () => {
      for (const { stats: s, position } of await seasonLines()) {
        if ((s.attempts ?? 0) > 0) expect(position, s.playerId).toBe('QB');
        if ((s.receptions ?? 0) > 0) expect(OFFENSE, s.playerId).toContain(position);
        if ((s.fieldGoalsAttempted ?? 0) > 0) expect(position, s.playerId).toBe('K');
        if ((s.tackles ?? 0) + (s.sacks ?? 0) + (s.defensiveInterceptions ?? 0) > 0) {
          expect(DEFENSE, s.playerId).toContain(position);
        }
      }
    });

    it('never makes more than it attempts', async () => {
      for (const { stats: s } of await seasonLines()) {
        expect(s.completions ?? 0, s.playerId).toBeLessThanOrEqual(s.attempts ?? 0);
        expect(s.receptions ?? 0, s.playerId).toBeLessThanOrEqual(s.targets ?? 0);
        expect(s.fieldGoalsMade ?? 0, s.playerId).toBeLessThanOrEqual(s.fieldGoalsAttempted ?? 0);
        expect(s.extraPointsMade ?? 0, s.playerId).toBeLessThanOrEqual(s.extraPointsAttempted ?? 0);
      }
    });

    it('never plays a player in more games than his team played', async () => {
      const gamesByTeam = new Map<string, number>();
      for (const game of played) {
        for (const teamId of [game.homeTeamId, game.awayTeamId]) {
          gamesByTeam.set(teamId, (gamesByTeam.get(teamId) ?? 0) + 1);
        }
      }
      for (const { stats: s, teamId } of await seasonLines()) {
        expect(s.gamesPlayed ?? 0, s.playerId).toBeLessThanOrEqual(
          gamesByTeam.get(String(teamId)) ?? 0
        );
      }
    });
  });
});
