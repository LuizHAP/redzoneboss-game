/**
 * GameFinalizationService tests
 *
 * Verifies the single game-completion path used by live games and background
 * workers:
 *  - marks the game completed with the final score
 *  - updates both teams' season records (standings)
 *  - aggregates player season stats from the saved plays
 *  - is idempotent (a second call must not double count anything)
 *  - accumulates stats across multiple games (week-over-week progression)
 */
import { eq, and } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { finalizeGame } from './gameFinalization';

import { getDatabase, initDatabase, executeRaw, closeDatabase } from '@/db/connection';
import { games, plays, playerStats, teamStats, teamGameStats } from '@/db/schema/schema';

function createSchema(): void {
  executeRaw(`
    CREATE TABLE games (
      id TEXT PRIMARY KEY,
      home_team_id TEXT NOT NULL,
      away_team_id TEXT NOT NULL,
      stadium_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      week INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      home_score INTEGER NOT NULL DEFAULT 0,
      away_score INTEGER NOT NULL DEFAULT 0,
      quarter INTEGER NOT NULL DEFAULT 0,
      time_remaining TEXT DEFAULT '15:00',
      possession TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE plays (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      quarter INTEGER NOT NULL,
      time TEXT NOT NULL,
      down INTEGER NOT NULL,
      distance INTEGER NOT NULL,
      yard_line INTEGER NOT NULL,
      play_type TEXT NOT NULL,
      result TEXT NOT NULL,
      yards_gained INTEGER NOT NULL DEFAULT 0,
      player_id TEXT,
      secondary_player_id TEXT,
      defensive_player_id TEXT,
      description TEXT NOT NULL,
      team_id TEXT NOT NULL,
      is_scoring INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE players (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      position TEXT NOT NULL,
      team_id TEXT,
      number INTEGER NOT NULL DEFAULT 0,
      age INTEGER NOT NULL DEFAULT 25,
      height INTEGER NOT NULL DEFAULT 72,
      weight INTEGER NOT NULL DEFAULT 200,
      college TEXT NOT NULL DEFAULT '',
      experience INTEGER NOT NULL DEFAULT 0,
      overall_rating INTEGER NOT NULL DEFAULT 75,
      salary REAL NOT NULL DEFAULT 0,
      contract_years INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active',
      is_starter INTEGER NOT NULL DEFAULT 0,
      depth_chart_position INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE player_stats (
      player_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      games_played INTEGER NOT NULL DEFAULT 0,
      passing_yards INTEGER DEFAULT 0,
      passing_touchdowns INTEGER DEFAULT 0,
      interceptions INTEGER DEFAULT 0,
      completions INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0,
      rushing_yards INTEGER DEFAULT 0,
      rushing_touchdowns INTEGER DEFAULT 0,
      carries INTEGER DEFAULT 0,
      receiving_yards INTEGER DEFAULT 0,
      receiving_touchdowns INTEGER DEFAULT 0,
      receptions INTEGER DEFAULT 0,
      targets INTEGER DEFAULT 0,
      tackles INTEGER DEFAULT 0,
      sacks INTEGER DEFAULT 0,
      forced_fumbles INTEGER DEFAULT 0,
      defensive_interceptions INTEGER DEFAULT 0,
      field_goals_made INTEGER DEFAULT 0,
      field_goals_attempted INTEGER DEFAULT 0,
      extra_points_made INTEGER DEFAULT 0,
      extra_points_attempted INTEGER DEFAULT 0,
      punts INTEGER DEFAULT 0,
      punt_yards INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (player_id, season_id)
    );
    CREATE TABLE team_stats (
      team_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      ties INTEGER NOT NULL DEFAULT 0,
      points_for INTEGER NOT NULL DEFAULT 0,
      points_against INTEGER NOT NULL DEFAULT 0,
      division_rank INTEGER,
      conference_rank INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (team_id, season_id)
    );
    CREATE TABLE team_game_stats (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      team_id TEXT NOT NULL,
      total_yards INTEGER NOT NULL DEFAULT 0,
      passing_yards INTEGER NOT NULL DEFAULT 0,
      rushing_yards INTEGER NOT NULL DEFAULT 0,
      passing_touchdowns INTEGER NOT NULL DEFAULT 0,
      rushing_touchdowns INTEGER NOT NULL DEFAULT 0,
      receiving_touchdowns INTEGER NOT NULL DEFAULT 0,
      return_touchdowns INTEGER NOT NULL DEFAULT 0,
      field_goals_made INTEGER NOT NULL DEFAULT 0,
      field_goals_attempted INTEGER NOT NULL DEFAULT 0,
      turnovers INTEGER NOT NULL DEFAULT 0,
      time_of_possession TEXT DEFAULT '00:00',
      first_downs INTEGER NOT NULL DEFAULT 0,
      third_down_conversions INTEGER NOT NULL DEFAULT 0,
      third_down_attempts INTEGER NOT NULL DEFAULT 0,
      penalties INTEGER NOT NULL DEFAULT 0,
      penalty_yards INTEGER NOT NULL DEFAULT 0,
      possessions INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

const SEASON = 'season-1';
const HOME = 'team-home';
const AWAY = 'team-away';

async function seedGame(gameId: string, homeScore: number, awayScore: number): Promise<void> {
  const db = getDatabase()!;

  await db.insert(games).values({
    id: gameId,
    homeTeamId: HOME,
    awayTeamId: AWAY,
    stadiumId: 'stadium-1',
    seasonId: SEASON,
    scheduledDate: '2026-09-13',
    week: 1,
    status: 'in_progress',
    homeScore,
    awayScore,
  });

  await db.insert(plays).values([
    {
      id: `${gameId}-p1`,
      gameId,
      quarter: 1,
      time: '10:00',
      down: 1,
      distance: 10,
      yardLine: 30,
      playType: 'pass',
      result: 'complete',
      yardsGained: 20,
      playerId: 'home-qb',
      secondaryPlayerId: 'home-wr',
      description: 'Pass complete',
      teamId: HOME,
      isScoring: false,
    },
    {
      id: `${gameId}-p2`,
      gameId,
      quarter: 1,
      time: '08:00',
      down: 1,
      distance: 10,
      yardLine: 50,
      playType: 'run',
      result: 'touchdown',
      yardsGained: 50,
      playerId: 'home-rb',
      description: 'TD run',
      teamId: HOME,
      isScoring: true,
    },
    {
      id: `${gameId}-p3`,
      gameId,
      quarter: 2,
      time: '05:00',
      down: 4,
      distance: 3,
      yardLine: 70,
      playType: 'field_goal',
      // worker engines label a made FG 'field_goal' (not 'field_goal_good')
      result: 'field_goal',
      yardsGained: 0,
      playerId: null,
      description: 'FG good',
      teamId: AWAY,
      isScoring: true,
    },
    {
      id: `${gameId}-p4`,
      gameId,
      quarter: 3,
      time: '12:00',
      down: 1,
      distance: 10,
      yardLine: 40,
      playType: 'screen',
      result: 'complete',
      yardsGained: 12,
      playerId: 'home-qb',
      secondaryPlayerId: 'home-wr',
      description: 'Screen pass complete',
      teamId: HOME,
      isScoring: false,
    },
  ]);
}

describe('finalizeGame', () => {
  beforeEach(async () => {
    closeDatabase();
    initDatabase({ inMemory: true });
    createSchema();

    // Players referenced by plays + a kicker for FG auto-assignment
    executeRaw(`
      INSERT INTO players (id, team_id, first_name, last_name, position) VALUES
        ('home-qb', '${HOME}', 'Home', 'QB', 'QB'),
        ('home-rb', '${HOME}', 'Home', 'RB', 'RB'),
        ('home-wr', '${HOME}', 'Home', 'WR', 'WR'),
        ('away-qb', '${AWAY}', 'Away', 'QB', 'QB'),
        ('away-k', '${AWAY}', 'Away', 'K', 'K');
    `);
  });

  afterEach(() => {
    closeDatabase();
  });

  it('marks the game completed with the provided final score', async () => {
    await seedGame('game-1', 20, 17);

    const result = await finalizeGame('game-1', { home: 24, away: 17 });
    expect(result.finalized).toBe(true);

    const db = getDatabase()!;
    const game = (await db.select().from(games).where(eq(games.id, 'game-1')))[0]!;
    expect(game.status).toBe('completed');
    expect(game.homeScore).toBe(24);
    expect(game.awayScore).toBe(17);
  });

  it('updates both teams season records (standings)', async () => {
    await seedGame('game-1', 24, 17);
    await finalizeGame('game-1');

    const db = getDatabase()!;
    const home = (
      await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, HOME), eq(teamStats.seasonId, SEASON)))
    )[0]!;
    const away = (
      await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, AWAY), eq(teamStats.seasonId, SEASON)))
    )[0]!;

    expect(home.wins).toBe(1);
    expect(home.losses).toBe(0);
    expect(home.pointsFor).toBe(24);
    expect(home.pointsAgainst).toBe(17);
    expect(away.wins).toBe(0);
    expect(away.losses).toBe(1);
    expect(away.pointsFor).toBe(17);
    expect(away.pointsAgainst).toBe(24);
  });

  it('aggregates player stats from plays, including screen passes and worker-style FG results', async () => {
    await seedGame('game-1', 24, 17);
    await finalizeGame('game-1');

    const db = getDatabase()!;
    const qb = (
      await db
        .select()
        .from(playerStats)
        .where(and(eq(playerStats.playerId, 'home-qb'), eq(playerStats.seasonId, SEASON)))
    )[0]!;
    const rb = (
      await db
        .select()
        .from(playerStats)
        .where(and(eq(playerStats.playerId, 'home-rb'), eq(playerStats.seasonId, SEASON)))
    )[0]!;
    const wr = (
      await db
        .select()
        .from(playerStats)
        .where(and(eq(playerStats.playerId, 'home-wr'), eq(playerStats.seasonId, SEASON)))
    )[0]!;
    const kicker = (
      await db
        .select()
        .from(playerStats)
        .where(and(eq(playerStats.playerId, 'away-k'), eq(playerStats.seasonId, SEASON)))
    )[0]!;

    // QB: 20yd pass + 12yd screen = 2 attempts, 2 completions, 32 yards
    expect(qb.attempts).toBe(2);
    expect(qb.completions).toBe(2);
    expect(qb.passingYards).toBe(32);
    expect(qb.gamesPlayed).toBe(1);

    // RB: 1 carry, 50 yards, 1 rushing TD
    expect(rb.carries).toBe(1);
    expect(rb.rushingYards).toBe(50);
    expect(rb.rushingTouchdowns).toBe(1);

    // WR: 2 receptions (pass + screen), 32 receiving yards
    expect(wr.receptions).toBe(2);
    expect(wr.receivingYards).toBe(32);

    // Kicker auto-assigned; worker result 'field_goal' counts as MADE
    expect(kicker.fieldGoalsAttempted).toBe(1);
    expect(kicker.fieldGoalsMade).toBe(1);
  });

  it('aggregates a team box score from the same plays as the player stats', async () => {
    await seedGame('game-1', 24, 17);
    await finalizeGame('game-1');

    const db = getDatabase()!;
    const home = (
      await db
        .select()
        .from(teamGameStats)
        .where(and(eq(teamGameStats.gameId, 'game-1'), eq(teamGameStats.teamId, HOME)))
    )[0]!;
    const away = (
      await db
        .select()
        .from(teamGameStats)
        .where(and(eq(teamGameStats.gameId, 'game-1'), eq(teamGameStats.teamId, AWAY)))
    )[0]!;

    // Home: 20yd pass + 50yd rush TD + 12yd screen = 32 passing, 50 rushing
    expect(home.passingYards).toBe(32);
    expect(home.rushingYards).toBe(50);
    expect(home.totalYards).toBe(82);
    expect(home.rushingTouchdowns).toBe(1);
    expect(home.passingTouchdowns).toBe(0);

    // Away: 1 made field goal, no yardage plays
    expect(away.fieldGoalsAttempted).toBe(1);
    expect(away.fieldGoalsMade).toBe(1);
    expect(away.totalYards).toBe(0);
  });

  it('credits an interception returned for a touchdown to the defense', async () => {
    await seedGame('game-1', 31, 17);
    const db = getDatabase()!;
    await db.insert(plays).values({
      id: 'game-1-pick-six',
      gameId: 'game-1',
      quarter: 4,
      time: '06:00',
      down: 2,
      distance: 8,
      yardLine: 35,
      playType: 'pass',
      result: 'interception',
      yardsGained: 0,
      playerId: null,
      description: 'Pass INTERCEPTED! Returned for a TOUCHDOWN!',
      teamId: AWAY,
      isScoring: true,
    });
    await finalizeGame('game-1');

    const box = async (teamId: string) =>
      (
        await db
          .select()
          .from(teamGameStats)
          .where(and(eq(teamGameStats.gameId, 'game-1'), eq(teamGameStats.teamId, teamId)))
      )[0]!;
    expect((await box(HOME)).returnTouchdowns).toBe(1);
    expect(await box(AWAY)).toMatchObject({
      returnTouchdowns: 0,
      passingTouchdowns: 0,
      turnovers: 1,
    });
  });

  it('credits a kickoff or punt returned for a touchdown to the receiving team', async () => {
    await seedGame('game-1', 24, 31);
    const db = getDatabase()!;
    const returnedKick = (id: string, playType: 'kickoff' | 'punt', teamId: string) => ({
      id,
      gameId: 'game-1',
      quarter: 3,
      time: '09:00',
      down: playType === 'punt' ? 4 : 1,
      distance: 10,
      yardLine: 30,
      playType,
      result: 'return_touchdown',
      yardsGained: 0,
      playerId: null,
      description: 'Returned for a TOUCHDOWN!',
      teamId,
      isScoring: true,
    });
    await db
      .insert(plays)
      .values([
        returnedKick('game-1-kick-six', 'kickoff', HOME),
        returnedKick('game-1-punt-six', 'punt', HOME),
      ]);
    await finalizeGame('game-1');

    const box = async (teamId: string) =>
      (
        await db
          .select()
          .from(teamGameStats)
          .where(and(eq(teamGameStats.gameId, 'game-1'), eq(teamGameStats.teamId, teamId)))
      )[0]!;
    expect((await box(AWAY)).returnTouchdowns).toBe(2);
    expect((await box(HOME)).returnTouchdowns).toBe(0);
  });

  it('is idempotent: a second call must not double count records or stats', async () => {
    await seedGame('game-1', 24, 17);

    const first = await finalizeGame('game-1');
    const second = await finalizeGame('game-1');

    expect(first.finalized).toBe(true);
    expect(second.finalized).toBe(false);
    expect(second.reason).toBe('already_completed');

    const db = getDatabase()!;
    const home = (
      await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, HOME), eq(teamStats.seasonId, SEASON)))
    )[0]!;
    expect(home.wins).toBe(1);
    expect(home.pointsFor).toBe(24);

    const qb = (
      await db
        .select()
        .from(playerStats)
        .where(and(eq(playerStats.playerId, 'home-qb'), eq(playerStats.seasonId, SEASON)))
    )[0]!;
    expect(qb.attempts).toBe(2);
    expect(qb.gamesPlayed).toBe(1);
  });

  it('accumulates stats and records across games (week-over-week progression)', async () => {
    await seedGame('game-1', 24, 17);
    await seedGame('game-2', 10, 31);

    await finalizeGame('game-1');
    await finalizeGame('game-2');

    const db = getDatabase()!;
    const home = (
      await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, HOME), eq(teamStats.seasonId, SEASON)))
    )[0]!;

    // Home won game 1 (24-17) and lost game 2 (10-31)
    expect(home.wins).toBe(1);
    expect(home.losses).toBe(1);
    expect(home.pointsFor).toBe(34);
    expect(home.pointsAgainst).toBe(48);

    // Player stats must be SUMS of both games, not the last game's values
    const qb = (
      await db
        .select()
        .from(playerStats)
        .where(and(eq(playerStats.playerId, 'home-qb'), eq(playerStats.seasonId, SEASON)))
    )[0]!;
    expect(qb.attempts).toBe(4);
    expect(qb.passingYards).toBe(64);
    expect(qb.gamesPlayed).toBe(2);
  });

  it('returns not_found for unknown games', async () => {
    const result = await finalizeGame('missing-game');
    expect(result.finalized).toBe(false);
    expect(result.reason).toBe('not_found');
  });
});
