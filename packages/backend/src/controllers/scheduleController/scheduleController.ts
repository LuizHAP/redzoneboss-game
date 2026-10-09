import { eq, and, desc, sql, or, ne } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

import { getDatabase, initDatabase, type Database } from '@/db/connection';
import {
  games,
  teams,
  seasons,
  teamStats,
  stadiums,
  gameSettings,
  plays,
  teamGameStats,
  playerStats,
} from '@/db/schema/schema';
import { findCurrentWeek } from '@/domains/season/findCurrentWeek/findCurrentWeek';
import { NotFoundError, BadRequestError, ConflictError } from '@/middleware/errorHandler';
import { DrizzleGameRepository } from '@/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@/repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '@/repositories/team/drizzleTeamRepository';
import {
  backgroundGameSimulation,
  type SimulationSpeed,
} from '@/services/backgroundGameSimulation/backgroundGameSimulation';
import { finalizeGame } from '@/services/gameFinalization/gameFinalization';
import { ScheduleGeneratorService } from '@/services/scheduleGenerator/scheduleGeneratorService';
import { PlayoffService } from '@/services/season/playoffService';
import { resolveCurrentSeasonId } from '@/services/season/resolveCurrentSeasonId';
import { SeasonManagementService } from '@/services/season/seasonManagementService';
import { simulateGameQuick, recalculateSeasonStats } from '@/simulation/simulationService';

// Helper function to get schedule generator service instance
function getScheduleGeneratorService(db: Database | null = getDatabase()) {
  if (!db) {
    throw new Error('Database not initialized');
  }
  const gameRepo = new DrizzleGameRepository(db);
  const teamRepo = new DrizzleTeamRepository(db);
  const seasonRepo = new DrizzleSeasonRepository(db);
  return new ScheduleGeneratorService(gameRepo, teamRepo, seasonRepo);
}

// Helper function to get playoff service instance
function getPlayoffService() {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }
  const gameRepo = new DrizzleGameRepository(db);
  const seasonRepo = new DrizzleSeasonRepository(db);
  return new PlayoffService(gameRepo, seasonRepo);
}

// Helper function to get season management service instance
function getSeasonManagementService(db: Database | null = getDatabase()): SeasonManagementService {
  if (!db) {
    throw new Error('Database not initialized');
  }
  const gameRepo = new DrizzleGameRepository(db);
  const teamRepo = new DrizzleTeamRepository(db);
  const seasonRepo = new DrizzleSeasonRepository(db);
  return new SeasonManagementService(gameRepo, teamRepo, seasonRepo);
}

// Local alias: every call site in this file already uses this name.
const resolveTargetSeasonId = resolveCurrentSeasonId;

/**
 * Schedule Controller
 * Handles season schedule generation, playoff bracket, and game management
 */

/**
 * Helper function to get round name
 */
function getRoundName(week: number): string {
  switch (week) {
    case 18:
      return 'Wild Card';
    case 19:
      return 'Divisional';
    case 20:
      return 'Conference Championship';
    case 21:
      return 'Super Bowl';
    default:
      return `Week ${week}`;
  }
}

/**
 * Generate a 16-game regular season schedule for all teams
 * @route POST /api/schedule/generate
 */
export async function generateSchedule(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId, startDate } = req.body;

  if (!seasonId) {
    throw BadRequestError('Season ID is required');
  }

  // Check if schedule already exists for this season
  const existingGames = await db
    .select({
      id: games.id,
      week: games.week,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
    })
    .from(games)
    .where(eq(games.seasonId, seasonId));

  if (existingGames.length > 0) {
    console.log(
      `[ScheduleController] Found ${existingGames.length} existing games for season ${seasonId}`
    );
    // Check for duplicate matchups in same week
    const existingMatchups = new Set();
    existingGames.forEach((game) => {
      const matchupKey = `${game.week}-${[game.homeTeamId, game.awayTeamId].sort().join('-')}`;
      if (existingMatchups.has(matchupKey)) {
        console.error(
          `[ScheduleController] 🚨 DUPLICATE GAME FOUND: ${game.homeTeamId} vs ${game.awayTeamId} in week ${game.week}`
        );
      }
      existingMatchups.add(matchupKey);
    });
    console.warn(`[ScheduleController] ⚠️  Regenerating schedule for season with existing games!`);
  }

  // Use the schedule generator service
  const service = getScheduleGeneratorService();
  const result = await service.generate({ seasonId, startDate });

  // Initialize team stats for the season
  const allTeams = await db.select().from(teams);
  const teamStatsToInsert = allTeams.map((team) => ({
    teamId: team.id,
    seasonId,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    divisionRank: null,
    conferenceRank: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  // Check if team stats already exist
  const existingStats = await db
    .select()
    .from(teamStats)
    .where(eq(teamStats.seasonId, seasonId))
    .limit(1);

  if (existingStats.length === 0) {
    await db.insert(teamStats).values(teamStatsToInsert);
  }

  // Update season status to regular
  await db
    .update(seasons)
    .set({ status: 'regular', currentWeek: 1, updatedAt: new Date().toISOString() })
    .where(eq(seasons.id, seasonId));

  res.json({
    success: true,
    data: {
      ...result,
      message: 'Schedule generated successfully',
    },
  });
}

/**
 * Get schedule for a specific week
 * @route GET /api/schedule/week/:week
 */
export async function getWeekSchedule(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { week } = req.params;
  const { seasonId } = req.query;

  if (!week) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);
  if (isNaN(weekNumber) || weekNumber < 1) {
    throw BadRequestError('Invalid week number');
  }

  // Build conditions
  const conditions = [eq(games.week, weekNumber)];

  // Resolve the same way getCurrentSeason/advance-week/reset do: explicit id wins,
  // otherwise the season pinned in game_settings, only falling back to "most recent
  // by year" as a last resort. Previously this fell straight to "most recent by
  // year", which picks essentially a random leftover test/validation season (year
  // is a random-looking test id, not a real ordering signal) instead of the season
  // the app is actually showing — see docs/BACKLOG.md.
  const targetSeasonId = await resolveTargetSeasonId(
    typeof seasonId === 'string' ? seasonId : undefined
  );
  if (targetSeasonId) {
    conditions.push(eq(games.seasonId, targetSeasonId));
  }

  // Get games for the week
  const weekGames = await db
    .select({
      id: games.id,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      stadiumId: games.stadiumId,
      seasonId: games.seasonId,
      scheduledDate: games.scheduledDate,
      week: games.week,
      status: games.status,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
      quarter: games.quarter,
      timeRemaining: games.timeRemaining,
    })
    .from(games)
    .where(and(...conditions))
    .orderBy(games.scheduledDate);

  // Enhance with team details
  const enhancedGames = await Promise.all(
    weekGames.map(async (game) => {
      const [homeTeam, awayTeam, stadium] = await Promise.all([
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, game.homeTeamId))
          .limit(1),
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, game.awayTeamId))
          .limit(1),
        db
          .select({
            id: stadiums.id,
            name: stadiums.name,
            city: stadiums.city,
          })
          .from(stadiums)
          .where(eq(stadiums.id, game.stadiumId))
          .limit(1),
      ]);

      return {
        ...game,
        homeTeam: homeTeam[0] || null,
        awayTeam: awayTeam[0] || null,
        stadium: stadium[0] || null,
      };
    })
  );

  res.json({
    success: true,
    data: {
      week: weekNumber,
      games: enhancedGames,
      count: enhancedGames.length,
    },
  });
}

/**
 * Get team schedule for the season
 * @route GET /api/schedule/team/:teamId
 */
export async function getTeamSchedule(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }
  const { seasonId } = req.query;

  // Verify team exists
  const team = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);

  if (team.length === 0) {
    throw NotFoundError(`Team with ID '${teamId}' not found`);
  }

  // Build season condition
  let seasonCondition: ReturnType<typeof eq> | undefined;
  const resolvedTeamScheduleSeasonId = await resolveTargetSeasonId(
    typeof seasonId === 'string' ? seasonId : undefined
  );
  if (resolvedTeamScheduleSeasonId) {
    seasonCondition = eq(games.seasonId, resolvedTeamScheduleSeasonId);
  }

  // Get all games for the team
  const teamGames = await db
    .select()
    .from(games)
    .where(
      and(
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId)),
        seasonCondition || sql`1=1`
      )
    )
    .orderBy(games.week);

  // Enhance with opponent details
  const enhancedGames = await Promise.all(
    teamGames.map(async (game) => {
      const isHome = game.homeTeamId === teamId;
      const opponentId = isHome ? game.awayTeamId : game.homeTeamId;

      const [opponent, stadium] = await Promise.all([
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, opponentId))
          .limit(1),
        db
          .select({
            id: stadiums.id,
            name: stadiums.name,
            city: stadiums.city,
          })
          .from(stadiums)
          .where(eq(stadiums.id, game.stadiumId))
          .limit(1),
      ]);

      // Determine result
      let result: 'win' | 'loss' | 'tie' | null = null;
      if (game.status === 'completed') {
        const teamScore = isHome ? game.homeScore : game.awayScore;
        const opponentScore = isHome ? game.awayScore : game.homeScore;
        if (teamScore > opponentScore) result = 'win';
        else if (teamScore < opponentScore) result = 'loss';
        else result = 'tie';
      }

      return {
        ...game,
        isHome,
        opponent: opponent[0] || null,
        stadium: stadium[0] || null,
        teamScore: isHome ? game.homeScore : game.awayScore,
        opponentScore: isHome ? game.awayScore : game.homeScore,
        result,
      };
    })
  );

  // Calculate record
  const record = {
    wins: enhancedGames.filter((g) => g.result === 'win').length,
    losses: enhancedGames.filter((g) => g.result === 'loss').length,
    ties: enhancedGames.filter((g) => g.result === 'tie').length,
  };

  const teamRow = team[0];
  if (!teamRow) {
    throw NotFoundError(`Team with ID '${teamId}' not found`);
  }

  res.json({
    success: true,
    data: {
      team: teamRow,
      games: enhancedGames,
      record,
      totalGames: enhancedGames.length,
    },
  });
}

/**
 * Get playoff seeding/standings
 * @route GET /api/schedule/playoffs/seeding
 */
export async function getPlayoffSeeding(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.query;

  // Get current or specified season
  const targetSeasonId = await resolveTargetSeasonId(seasonId as string | undefined);

  if (!targetSeasonId) {
    throw NotFoundError('No season found');
  }

  // Use PlayoffService to calculate seeding
  const playoffService = getPlayoffService();
  const seeding = await playoffService.calculatePlayoffSeeding(targetSeasonId);

  res.json({
    success: true,
    data: {
      seasonId: targetSeasonId,
      afc: {
        seeding: seeding.afc.seeding,
        divisionWinners: seeding.afc.divisionWinners,
        wildCards: seeding.afc.wildCards,
      },
      nfc: {
        seeding: seeding.nfc.seeding,
        divisionWinners: seeding.nfc.divisionWinners,
        wildCards: seeding.nfc.wildCards,
      },
    },
  });
}

/**
 * Generate playoff bracket based on current standings
 * @route POST /api/schedule/playoffs/generate
 */
export async function generatePlayoffBracket(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.body;

  if (!seasonId) {
    throw BadRequestError('Season ID is required');
  }

  // Use PlayoffService to generate bracket
  const playoffService = getPlayoffService();
  const bracket = await playoffService.generatePlayoffBracket(seasonId);

  res.json({
    success: true,
    data: {
      ...bracket,
      message: 'Playoff bracket generated successfully. Wild Card Round games scheduled.',
    },
  });
}

/**
 * Get playoff bracket
 * @route GET /api/schedule/playoffs/bracket
 */
export async function getPlayoffBracket(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.query;

  const targetSeasonId = await resolveTargetSeasonId(seasonId as string | undefined);

  if (!targetSeasonId) {
    throw NotFoundError('No season found');
  }

  // Get playoff games (week >= 18)
  const playoffGames = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, targetSeasonId), sql`${games.week} >= 18`))
    .orderBy(games.week, games.scheduledDate);

  // Enhance with team details
  const enhancedGames = await Promise.all(
    playoffGames.map(async (game) => {
      const [homeTeam, awayTeam] = await Promise.all([
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
          })
          .from(teams)
          .where(eq(teams.id, game.homeTeamId))
          .limit(1),
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
          })
          .from(teams)
          .where(eq(teams.id, game.awayTeamId))
          .limit(1),
      ]);

      return {
        ...game,
        homeTeam: homeTeam[0] || null,
        awayTeam: awayTeam[0] || null,
        round: getRoundName(game.week),
      };
    })
  );

  // Group by round
  const bracket = {
    wildCard: enhancedGames.filter((g) => g.week === 18),
    divisional: enhancedGames.filter((g) => g.week === 19),
    conference: enhancedGames.filter((g) => g.week === 20),
    superBowl: enhancedGames.filter((g) => g.week === 21),
  };

  res.json({
    success: true,
    data: {
      seasonId: targetSeasonId,
      bracket,
      totalGames: enhancedGames.length,
    },
  });
}

/**
 * Create or get current season
 * @route POST /api/schedule/season
 *
 * @param req.body.year - Season year (optional, defaults to current year)
 * @param req.body.name - Season name (optional, defaults to "{year} NFL Season")
 * @param req.body.setAsCurrent - Whether to set this season as the current season
 *   in game_settings (optional, defaults to false). Pass true when the user is
 *   starting a new season from the UI; omit or pass false for test/E2E seasons
 *   to avoid hijacking the user's real franchise season.
 */
export async function createSeason(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { year, name, setAsCurrent = false } = req.body;
  const seasonYear = year || new Date().getFullYear();
  const seasonName = name || `${seasonYear} NFL Season`;

  // Check if season already exists
  const existingSeason = await db
    .select()
    .from(seasons)
    .where(eq(seasons.year, seasonYear))
    .limit(1);

  const existing = existingSeason[0];
  if (existing) {
    res.json({
      success: true,
      data: {
        season: existing,
        created: false,
      },
    });
    return;
  }

  // Create new season
  const seasonId = uuidv4();
  const now = new Date().toISOString();

  await db.insert(seasons).values({
    id: seasonId,
    year: seasonYear,
    name: seasonName,
    status: 'upcoming',
    currentWeek: 0,
    totalWeeks: 18,
    createdAt: now,
    updatedAt: now,
  });

  const newSeason = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);

  // Only pin the new season as current when explicitly requested.
  // This prevents test/E2E seasons from hijacking the user's real franchise.
  if (setAsCurrent) {
    const settings = await db
      .select()
      .from(gameSettings)
      .where(eq(gameSettings.id, 'default'))
      .limit(1);

    if (settings.length === 0) {
      await db.insert(gameSettings).values({
        id: 'default',
        currentSeasonId: seasonId,
        localStorageMigrated: false,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await db
        .update(gameSettings)
        .set({
          currentSeasonId: seasonId,
          updatedAt: now,
        })
        .where(eq(gameSettings.id, 'default'));
    }
  }

  const createdSeason = newSeason[0];
  if (!createdSeason) {
    throw new Error('Failed to create season');
  }
  res.json({
    success: true,
    data: {
      season: createdSeason,
      created: true,
    },
  });
}

/**
 * Get current season
 * @route GET /api/schedule/season/current
 *
 * Returns the current season based on game_settings.current_season_id.
 * If not set, falls back to the most recent season by year.
 */
export async function getCurrentSeason(_req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  // First, check game_settings for the current season
  const settings = await db
    .select()
    .from(gameSettings)
    .where(eq(gameSettings.id, 'default'))
    .limit(1);

  let currentSeason = null;

  const settingsRow = settings[0];
  if (settingsRow?.currentSeasonId) {
    const seasonResult = await db
      .select()
      .from(seasons)
      .where(eq(seasons.id, settingsRow.currentSeasonId))
      .limit(1);

    if (seasonResult.length > 0) {
      currentSeason = seasonResult[0];
    }
  }

  // Fall back to most recent season if not set in game_settings
  if (!currentSeason) {
    const seasonResult = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

    if (seasonResult.length === 0) {
      res.json({
        success: true,
        data: {
          season: null,
          message: 'No season found. Create a new season first.',
        },
      });
      return;
    }

    currentSeason = seasonResult[0];
  }

  if (!currentSeason) {
    res.json({
      success: true,
      data: {
        season: null,
        teamStats: [],
        currentWeek: 1,
        message: 'No season found. Create a new season first.',
      },
    });
    return;
  }

  // Get team stats for current season
  const seasonTeamStats = await db
    .select()
    .from(teamStats)
    .where(eq(teamStats.seasonId, currentSeason.id));

  const seasonGames = await db
    .select({ week: games.week, status: games.status })
    .from(games)
    .where(eq(games.seasonId, currentSeason.id));

  const currentWeek = findCurrentWeek(seasonGames);

  // Override the season's currentWeek with the calculated value
  // The database value may be stale, so we use the calculated value
  const seasonWithCorrectWeek = {
    ...currentSeason,
    currentWeek,
  };

  res.json({
    success: true,
    data: {
      season: seasonWithCorrectWeek,
      teamStats: seasonTeamStats,
      currentWeek,
    },
  });
}

/**
 * Set current season
 * @route PUT /api/schedule/season/current
 *
 * Updates the game_settings to set which season is currently active.
 * This allows the user to manually select which season should be considered "current"
 * instead of always using the most recent season by year.
 */
export async function setCurrentSeason(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.body;

  if (!seasonId) {
    throw BadRequestError('seasonId is required');
  }

  // Verify the season exists
  const season = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);

  if (season.length === 0) {
    throw NotFoundError(`Season with ID '${seasonId}' not found`);
  }

  // Get or create game settings
  const settings = await db
    .select()
    .from(gameSettings)
    .where(eq(gameSettings.id, 'default'))
    .limit(1);

  const now = new Date().toISOString();

  if (settings.length === 0) {
    // Create settings if they don't exist
    await db.insert(gameSettings).values({
      id: 'default',
      currentSeasonId: seasonId,
      localStorageMigrated: false,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    // Update existing settings
    await db
      .update(gameSettings)
      .set({
        currentSeasonId: seasonId,
        updatedAt: now,
      })
      .where(eq(gameSettings.id, 'default'));
  }

  const seasonRow = season[0];
  if (!seasonRow) {
    throw NotFoundError(`Season with ID '${seasonId}' not found`);
  }
  res.json({
    success: true,
    data: {
      season: seasonRow,
      message: `Current season set to ${seasonRow.name}`,
    },
  });
}

/**
 * Helper function to save plays from frontend
 */
async function savePlaysFromFrontend(
  db: ReturnType<typeof getDatabase>,
  events: Array<Record<string, unknown>>,
  gameId: string,
  homeTeamId: string,
  awayTeamId: string
) {
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Process all play events (not just scoring)
  const playEvents = events.filter(
    (event) => event.eventType === 'play' || event.eventType === 'scoring'
  );

  for (const event of playEvents) {
    const quarter = typeof event.quarter === 'number' ? event.quarter : 1;
    const time = typeof event.time === 'string' ? event.time : '00:00';
    const description = typeof event.description === 'string' ? event.description : '';
    const details =
      event.details && typeof event.details === 'object'
        ? (event.details as Record<string, unknown>)
        : {};

    // Determine team ID from details
    let teamId = homeTeamId;
    if (details.offenseTeamId && typeof details.offenseTeamId === 'string') {
      teamId = details.offenseTeamId === homeTeamId ? homeTeamId : awayTeamId;
    } else if (details.scoringTeamId && typeof details.scoringTeamId === 'string') {
      teamId = details.scoringTeamId === homeTeamId ? homeTeamId : awayTeamId;
    }

    // Determine play type
    const playType = (typeof details.playType === 'string' ? details.playType : 'run') as
      | 'run'
      | 'pass'
      | 'punt'
      | 'field_goal'
      | 'kickoff'
      | 'extra_point'
      | 'two_point_conversion'
      | 'kneel'
      | 'spike';

    await db.insert(plays).values({
      id: uuidv4(),
      gameId,
      quarter,
      time,
      down: typeof details.down === 'number' ? details.down : 1,
      distance: typeof details.distance === 'number' ? details.distance : 0,
      yardLine: typeof details.yardLine === 'number' ? details.yardLine : 0,
      playType,
      result: typeof details.result === 'string' ? details.result : 'complete',
      yardsGained: typeof details.yardsGained === 'number' ? details.yardsGained : 0,
      playerId: (details.primaryPlayerId as string) || null,
      secondaryPlayerId: (details.secondaryPlayerId as string) || null,
      description,
      teamId,
      isScoring: typeof details.isScoring === 'boolean' ? details.isScoring : false,
    });
  }
}

/**
 * Save live game result (for user games)
 * @route POST /api/schedule/game/:gameId/save-live-result
 */
export async function saveLiveGameResult(req: Request, res: Response) {
  const { gameId } = req.params;
  if (!gameId) {
    throw BadRequestError('Game ID is required');
  }
  const { homeScore, awayScore, plays: playsFromFrontend } = req.body;

  console.log(
    `[ScheduleController] 💾 Saving live game result for ${gameId}: ${homeScore}-${awayScore}`
  );

  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Get team IDs and status from the game
  const gameData = await db
    .select({
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      status: games.status,
    })
    .from(games)
    .where(eq(games.id, gameId))
    .limit(1);

  const gameRow = gameData[0];
  if (!gameRow) {
    throw new Error(`Game ${gameId} not found`);
  }

  // Idempotency guard: a game already finalized must not be saved again,
  // otherwise plays/stats would be double counted on retries.
  if (gameRow.status === 'completed') {
    console.warn(`[ScheduleController] Game ${gameId} already completed - skipping save`);
    res.json({
      success: true,
      message: 'Game was already completed; result not saved again',
    });
    return;
  }

  // Update clock fields; score + status are written by finalizeGame below
  await db
    .update(games)
    .set({
      quarter: 4,
      timeRemaining: '00:00',
      updatedAt: new Date().toISOString(),
    })
    .where(eq(games.id, gameId));

  // Diagnostic: plays already persisted for this game before this batch (real-time
  // backend inserts from executeLivePlay). Compared against what the frontend is
  // about to submit, this is the signature to look for if a live game's play-by-play
  // log has a gap (see sim-data-integrity-findings memory).
  const existingPlays = await db.select().from(plays).where(eq(plays.gameId, gameId));
  const minQuarterFromFrontend =
    Array.isArray(playsFromFrontend) && playsFromFrontend.length > 0
      ? Math.min(
          ...playsFromFrontend.map((e: Record<string, unknown>) =>
            typeof e.quarter === 'number' ? e.quarter : 1
          )
        )
      : null;
  if (existingPlays.length === 0 && minQuarterFromFrontend !== null && minQuarterFromFrontend > 1) {
    console.warn(
      `[ScheduleController] ⚠️ Game ${gameId}: no plays were ever saved in real time (0 rows ` +
        `before this request), and the frontend's own play log starts at quarter ` +
        `${minQuarterFromFrontend} instead of 1. Everything before that quarter is unaccounted ` +
        `for — likely a reset/reload of the frontend's local play history mid-game.`
    );
  }

  // Save plays if provided
  console.log(
    `[ScheduleController] Received ${playsFromFrontend?.length || 0} plays for game ${gameId} ` +
      `(${existingPlays.length} already in DB from real-time saves)`
  );
  if (existingPlays.length > 0) {
    // The backend recorded these plays as they happened, with real player ids; adding the
    // frontend's copy would make finalizeGame count every play twice.
    console.log(`[ScheduleController] Keeping the ${existingPlays.length} plays recorded live`);
  } else if (playsFromFrontend && playsFromFrontend.length > 0) {
    console.log(
      `[ScheduleController] First play sample:`,
      JSON.stringify(playsFromFrontend[0], null, 2)
    );
    await savePlaysFromFrontend(
      db,
      playsFromFrontend,
      gameId,
      gameRow.homeTeamId,
      gameRow.awayTeamId
    );
    console.log(`[ScheduleController] ✅ Saved ${playsFromFrontend.length} plays for ${gameId}`);
  } else {
    console.warn(`[ScheduleController] ⚠️ No plays received for game ${gameId}`);
  }

  // Finalize: marks the game completed with the final score, updates both
  // teams' season records, and aggregates player + team box-score stats from
  // the saved plays (server-computed, so it can't drift from or depend on
  // whatever the frontend still had in memory). Idempotent — finalizeGame
  // skips games already completed.
  await finalizeGame(gameId, { home: homeScore, away: awayScore });
  console.log(`[ScheduleController] ✅ Finalized game ${gameId} (records + player + team stats)`);

  res.json({
    success: true,
    message: 'Live game result saved successfully',
  });
}

/**
 * Simulate game result
 * @route POST /api/schedule/game/:gameId/simulate
 */
export async function simulateGame(req: Request, res: Response) {
  const { gameId } = req.params;
  if (!gameId) {
    throw BadRequestError('Game ID is required');
  }
  console.log(
    `[ScheduleController] 🚨 simulateGame called for game ${gameId} - THIS SHOULD NOT HAPPEN FOR USER GAMES!`
  );

  const result = await simulateGameQuick(gameId);

  res.json({
    success: true,
    data: {
      game: {
        id: gameId,
        status: 'completed',
        homeScore: result.finalScore.home,
        awayScore: result.finalScore.away,
        quarter: 4,
        timeRemaining: '00:00',
      },
      result: {
        homeScore: result.finalScore.home,
        awayScore: result.finalScore.away,
        winner:
          result.finalScore.home > result.finalScore.away
            ? 'home'
            : result.finalScore.away > result.finalScore.home
              ? 'away'
              : 'tie',
      },
    },
  });
}

function parseRequestedWeek(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  throw BadRequestError('week must be a positive integer');
}

/**
 * Advance season to next week
 * @route POST /api/schedule/advance-week
 */
export async function advanceWeek(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.body;
  const requestedWeek = parseRequestedWeek(req.body.week);

  const targetSeasonId = await resolveTargetSeasonId(seasonId);

  if (!targetSeasonId) {
    throw NotFoundError('No season found');
  }

  const seasonResult = await db
    .select()
    .from(seasons)
    .where(eq(seasons.id, targetSeasonId))
    .limit(1);

  const seasonRow = seasonResult[0];
  if (!seasonRow) {
    throw NotFoundError('Season not found');
  }
  // The stored week goes stale when the background games finish a week, so a caller that names
  // the week it closes is trusted instead, and sending it twice cannot advance two weeks.
  const currentWeek = requestedWeek ?? (seasonRow.currentWeek || 1);

  if (requestedWeek !== undefined) {
    const unfinishedGames = await db
      .select({ id: games.id })
      .from(games)
      .where(
        and(
          eq(games.seasonId, targetSeasonId),
          eq(games.week, currentWeek),
          ne(games.status, 'completed')
        )
      );

    if (unfinishedGames.length > 0) {
      throw ConflictError(
        `Cannot advance past week ${currentWeek}: ${unfinishedGames.length} game(s) of that week are not completed.`
      );
    }
  }

  // [GR-WEEK-1] You cannot advance to the next week while any game of the
  // current week is still being simulated. The user's live game and the
  // background sims must all FINISH first — if a background game will end a few
  // seconds later, advancing is blocked (409) rather than force-completing it at
  // a mid-game score. The client should retry once the games report completed.
  const inProgressGames = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, targetSeasonId),
        eq(games.week, currentWeek),
        eq(games.status, 'in_progress')
      )
    );

  if (inProgressGames.length > 0) {
    throw ConflictError(
      `Cannot advance to the next week: ${inProgressGames.length} game(s) in week ${currentWeek} are still in progress. Wait for all games to finish.`
    );
  }

  // Stop background simulation for the current week and complete any in-progress games
  await backgroundGameSimulation.stopWeekSimulation(currentWeek);

  // Worker scores (when a background worker was mid-game) take priority. Read before the
  // transaction: it goes through the shared connection, which the transaction holds.
  const workerStatus = await backgroundGameSimulation.getSimulationStatus(currentWeek);

  const result = await db.transaction(async (tx) => {
    // Recalculate season stats to ensure everything is up-to-date before advancing
    // This catches any stats that weren't updated during background simulation
    await recalculateSeasonStats(targetSeasonId, tx);

    // Create season management service
    const seasonManagementService = getSeasonManagementService(tx);

    // Complete in-progress games function (passed to service)
    const completeGamesFn = async (
      gamesToComplete: Array<{
        id: string;
        homeTeamId: string;
        awayTeamId: string;
        homeScore: number;
        awayScore: number;
        status: string;
      }>
    ) => {
      for (const game of gamesToComplete) {
        const worker = workerStatus.find((w) => w.gameId === game.id);

        await tx
          .update(games)
          .set({
            quarter: 4,
            timeRemaining: '00:00',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(games.id, game.id));

        // finalizeGame marks the game completed, updates both teams' season
        // records and aggregates player stats from the saved plays. Idempotent,
        // so games the workers already finalized are skipped automatically.
        await finalizeGame(
          game.id,
          worker ? { home: worker.homeScore, away: worker.awayScore } : undefined,
          tx
        );
      }
    };

    // Delegate to service
    return seasonManagementService.advanceWeek(targetSeasonId, currentWeek, completeGamesFn);
  });

  res.json({
    success: true,
    data: result,
  });
}

/**
 * Reset season (development only)
 * @route POST /api/schedule/reset-season
 */
export async function resetSeason(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.body;

  const targetSeasonId = await resolveTargetSeasonId(seasonId);

  if (!targetSeasonId) {
    throw NotFoundError('No season found');
  }

  const seasonResult = await db
    .select()
    .from(seasons)
    .where(eq(seasons.id, targetSeasonId))
    .limit(1);

  const seasonRowReset = seasonResult[0];
  if (!seasonRowReset) {
    throw NotFoundError('Season not found');
  }

  // Background games still running would keep writing plays for the games deleted below.
  await backgroundGameSimulation.stopAll();

  const result = await db.transaction(async (tx) => {
    // Create season management service
    const seasonManagementService = getSeasonManagementService(tx);

    // Delete games function (passed to service)
    const deleteGamesFn = async (sid: string) => {
      // Get all game IDs for this season first
      const seasonGames = await tx
        .select({ id: games.id })
        .from(games)
        .where(eq(games.seasonId, sid));

      const gameIds = seasonGames.map((g) => g.id);

      // Delete in correct order to avoid FOREIGN KEY constraint errors
      // 1. Delete plays that reference games
      if (gameIds.length > 0) {
        for (const gameId of gameIds) {
          await tx.delete(plays).where(eq(plays.gameId, gameId));
        }
      }

      // 2. Delete teamGameStats that reference games
      if (gameIds.length > 0) {
        for (const gameId of gameIds) {
          await tx.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));
        }
      }

      // 3. Delete all games for this season
      await tx.delete(games).where(eq(games.seasonId, sid));

      // 4. Delete team stats for this season
      await tx.delete(teamStats).where(eq(teamStats.seasonId, sid));

      // 5. Delete player stats for this season
      await tx.delete(playerStats).where(eq(playerStats.seasonId, sid));
    };

    // Insert team stats function (passed to service)
    const insertTeamStatsFn = async (stats: (typeof teamStats.$inferInsert)[]) => {
      await tx.insert(teamStats).values(stats).onConflictDoNothing();
    };

    // Regenerate schedule function (passed to service)
    const regenerateScheduleFn = async (sid: string, seasonYear: number) => {
      const service = getScheduleGeneratorService(tx);
      const scheduleResult = await service.generate({
        seasonId: sid,
        startDate: seasonRowReset.startDate || new Date(seasonYear, 8, 8).toISOString(), // Default: Sep 8
      });
      return scheduleResult;
    };

    // Delegate to service
    const reset = await seasonManagementService.resetSeason(
      targetSeasonId,
      seasonRowReset.year,
      deleteGamesFn,
      insertTeamStatsFn,
      regenerateScheduleFn
    );

    // Update season status to regular season week 1
    await tx
      .update(seasons)
      .set({
        status: 'regular',
        currentWeek: 1,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(seasons.id, targetSeasonId));

    return reset;
  });

  res.json({
    success: true,
    data: {
      seasonId: result.seasonId,
      message: 'Season reset successfully. Schedule regenerated with fresh stats.',
      gamesGenerated: result.gamesGenerated,
      teamsScheduled: result.teamsScheduled,
    },
  });
}

/**
 * Simulate all background games for a specific week (excluding user's game)
 * @route POST /api/schedule/week/:week/simulate-background
 */
export async function simulateWeekBackgroundGames(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const { excludeGameId } = req.body;
  const weekNumber = parseInt(week, 10);

  console.log(
    `[BackgroundSim] simulateWeekBackgroundGames called for week ${weekNumber}, excludeGameId: ${excludeGameId || 'none'}`
  );

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  // Get current season
  const seasonId = await resolveTargetSeasonId();
  if (!seasonId) {
    throw NotFoundError('No season found');
  }

  // Get all games for this week
  const weekGamesQuery = db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, weekNumber)));

  const allWeekGames = await weekGamesQuery;
  console.log(`[BackgroundSim] Found ${allWeekGames.length} total games for week ${weekNumber}`);

  // Only simulate scheduled games (not in_progress or completed)
  const weekGames = allWeekGames.filter((g) => g.status === 'scheduled');
  console.log(`[BackgroundSim] Found ${weekGames.length} scheduled games for week ${weekNumber}`);

  // Filter out the user's game if provided
  const gamesToSimulate = excludeGameId
    ? weekGames.filter((g) => g.id !== excludeGameId)
    : weekGames;

  console.log(`[BackgroundSim] After filtering, ${gamesToSimulate.length} games to simulate`);
  if (excludeGameId) {
    console.log(`[BackgroundSim] Excluded game: ${excludeGameId}`);
  }

  // Log all games for debugging
  allWeekGames.forEach((game) => {
    console.log(
      `[BackgroundSim] Game ${game.id}: ${game.homeTeamId} vs ${game.awayTeamId} - Status: ${game.status}`
    );
  });

  if (gamesToSimulate.length === 0) {
    res.json({
      success: true,
      data: {
        message: 'No games to simulate',
        simulatedCount: 0,
      },
    });
    return;
  }

  // Simulate each game using the simulation engine
  const simulatedGames = [];

  console.log(
    `[BackgroundSim] Starting simulation of ${gamesToSimulate.length} games:`,
    gamesToSimulate.map((g) => `${g.homeTeamId} vs ${g.awayTeamId} (${g.id})`)
  );

  for (const game of gamesToSimulate) {
    console.log(
      `[BackgroundSim] Simulating game ${game.id}: ${game.homeTeamId} vs ${game.awayTeamId}`
    );
    try {
      // Use the background simulation service with NFL-realistic play-by-play logic
      const result = await backgroundGameSimulation.simulateGameInstant(game.id);

      simulatedGames.push({
        id: game.id,
        homeTeamId: game.homeTeamId,
        awayTeamId: game.awayTeamId,
        homeScore: result.finalScore.home,
        awayScore: result.finalScore.away,
        status: 'completed',
      });
    } catch (error) {
      console.error(`Error simulating game ${game.id}:`, error);
      // Continue with other games even if one fails
    }
  }

  // Team stats are already updated by simulateGameInstant

  res.json({
    success: true,
    data: {
      message: `Successfully simulated ${simulatedGames.length} games`,
      simulatedCount: simulatedGames.length,
      games: simulatedGames,
    },
  });
}

/**
 * Get live status of all games for a specific week
 * @route GET /api/schedule/week/:week/live-status
 */
export async function getWeekGamesLiveStatus(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  const seasonId = await resolveTargetSeasonId();
  if (!seasonId) {
    throw NotFoundError('No season found');
  }

  // Get all games for this week with team info
  const weekGames = await db
    .select({
      id: games.id,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
      status: games.status,
      quarter: games.quarter,
      timeRemaining: games.timeRemaining,
    })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, weekNumber)));

  res.json({
    success: true,
    data: weekGames,
  });
}

/**
 * Start gradual background simulation for all games in a week
 * @route POST /api/schedule/week/:week/start-background-simulation
 */
export async function startBackgroundSimulation(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const { excludeGameId, simulationSpeed = 'normal' } = req.body;
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  const seasonId = await resolveTargetSeasonId();
  if (!seasonId) {
    throw NotFoundError('No season found');
  }

  // Start background simulation
  await backgroundGameSimulation.startWeekSimulation(
    weekNumber,
    seasonId,
    excludeGameId,
    simulationSpeed
  );

  res.json({
    success: true,
    data: {
      message: `Background simulation started for week ${weekNumber}`,
      week: weekNumber,
      excludedGame: excludeGameId,
      speed: simulationSpeed,
    },
  });
}

/**
 * Stop background simulation for a week
 * @route POST /api/schedule/week/:week/stop-background-simulation
 */
export async function stopBackgroundSimulation(req: Request, res: Response) {
  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  await backgroundGameSimulation.stopWeekSimulation(weekNumber);

  res.json({
    success: true,
    data: {
      message: `Background simulation stopped for week ${weekNumber}`,
      week: weekNumber,
    },
  });
}

/**
 * Accelerate background simulation for a week to finish quickly
 * @route POST /api/schedule/week/:week/accelerate-background-simulation
 */
export async function accelerateBackgroundSimulation(req: Request, res: Response) {
  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  const { simulationSpeed = 'fast' } = req.body;

  const seasonId = await resolveTargetSeasonId();
  if (!seasonId) {
    throw NotFoundError('No season found');
  }

  await backgroundGameSimulation.accelerateWeekSimulation(weekNumber, seasonId);

  res.json({
    success: true,
    data: {
      message: `Background simulation accelerated for week ${weekNumber}`,
      week: weekNumber,
      speed: simulationSpeed,
    },
  });
}

/**
 * Pause background simulation for a week (keeps state, stops intervals)
 * @route POST /api/schedule/week/:week/pause-background-simulation
 */
export async function pauseBackgroundSimulation(req: Request, res: Response) {
  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  backgroundGameSimulation.pauseWeekSimulation(weekNumber);

  res.json({
    success: true,
    data: {
      message: `Background simulation paused for week ${weekNumber}`,
      week: weekNumber,
    },
  });
}

/**
 * Resume background simulation for a week
 * @route POST /api/schedule/week/:week/resume-background-simulation
 */
export async function resumeBackgroundSimulation(req: Request, res: Response) {
  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  const { simulationSpeed = 'normal' } = req.body;

  backgroundGameSimulation.resumeWeekSimulation(weekNumber, simulationSpeed as SimulationSpeed);

  res.json({
    success: true,
    data: {
      message: `Background simulation resumed for week ${weekNumber}`,
      week: weekNumber,
    },
  });
}

/**
 * Get enhanced live status with background simulation data
 * @route GET /api/schedule/week/:week/live-status-enhanced
 */
export async function getWeekGamesLiveStatusEnhanced(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { week } = req.params;
  if (week === undefined) {
    throw BadRequestError('Week is required');
  }
  const weekNumber = parseInt(week, 10);

  if (isNaN(weekNumber)) {
    throw BadRequestError('Invalid week number');
  }

  // From memory: the team records getSimulationStatus reads from the database go unused here
  const simulationStatus = backgroundGameSimulation.getWeekScoreboard(weekNumber);

  const seasonId = await resolveTargetSeasonId();
  if (!seasonId) {
    throw NotFoundError('No season found');
  }

  // Get all games for this week from database
  const weekGames = await db
    .select({
      id: games.id,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
      status: games.status,
      quarter: games.quarter,
      timeRemaining: games.timeRemaining,
    })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, weekNumber)));

  // Merge database data with live simulation data
  const enhancedGames = weekGames.map((game) => {
    const simStatus = simulationStatus.find((s) => s.id === game.id);

    if (simStatus) {
      return {
        ...game,
        homeScore: simStatus.homeScore,
        awayScore: simStatus.awayScore,
        quarter: simStatus.quarter,
        timeRemaining: simStatus.timeRemaining,
        status: simStatus.status,
        lastPlayDescription: simStatus.lastPlayDescription,
        lastScoringTeam: simStatus.lastScoringTeam,
        lastHighlight: simStatus.lastHighlight,
      };
    }

    return game;
  });

  res.json({
    success: true,
    data: enhancedGames,
  });
}

/**
 * Reset a game to its initial state (scheduled)
 * This allows the user to restart a game from the beginning
 * @route POST /api/schedule/game/:gameId/reset
 */
export async function resetGame(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { gameId } = req.params;
  if (!gameId) {
    throw BadRequestError('Game ID is required');
  }

  await db
    .update(games)
    .set({
      status: 'scheduled',
      homeScore: 0,
      awayScore: 0,
      quarter: 0,
      timeRemaining: '15:00',
      possession: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(games.id, gameId));

  // Delete all plays for this game
  await db.delete(plays).where(eq(plays.gameId, gameId));

  // Reset team game stats for this game
  await db.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));

  console.log(`[ScheduleController] Game ${gameId} has been reset to scheduled state`);

  res.json({
    success: true,
    data: {
      gameId,
      status: 'scheduled',
      message: 'Game has been reset. You can now restart from the beginning.',
    },
  });
}
