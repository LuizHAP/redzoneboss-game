import {
  games,
  teams,
  seasons,
  teamStats,
  stadiums,
  gameSettings,
  plays,
} from '@endzone/database/schema/schema';
import { findCurrentWeek } from '@endzone/league/domains/season/findCurrentWeek/findCurrentWeek';
import { DrizzleGameRepository } from '@endzone/league/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@endzone/league/repositories/season/drizzleSeasonRepository';
import { finalizeGame } from '@endzone/league/services/gameFinalization/gameFinalization';
import { generateSeasonSchedule } from '@endzone/league/services/scheduleGenerator/generateSeasonSchedule';
import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { createSeason as createLeagueSeason } from '@endzone/league/services/season/createSeason';
import { PlayoffService } from '@endzone/league/services/season/playoffService';
import { resetSeason as resetLeagueSeason } from '@endzone/league/services/season/resetSeason';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';
import { eq, and, desc, sql, or } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

import { getDatabase, initDatabase, requireDatabase } from '@/db/connection';
import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';
import { simulateGameQuick } from '@/simulation/simulationService';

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

// Local alias: every call site in this file already uses this name.
const resolveTargetSeasonId = (seasonId?: string | undefined) =>
  resolveCurrentSeasonId(requireDatabase(), seasonId);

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
  const { seasonId, startDate } = req.body;
  if (typeof seasonId !== 'string' || seasonId === '') {
    throw BadRequestError('Season ID is required');
  }

  const result = await generateSeasonSchedule(requireDatabase(), {
    seasonId,
    ...(typeof startDate === 'string' ? { startDate } : {}),
  });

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
  const { year, name, setAsCurrent } = req.body;
  const data = await createLeagueSeason(requireDatabase(), {
    year: typeof year === 'number' && year !== 0 ? year : undefined,
    name: typeof name === 'string' && name !== '' ? name : undefined,
    setAsCurrent: setAsCurrent === true,
  });

  res.json({ success: true, data });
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
  await finalizeGame(gameId, { home: homeScore, away: awayScore }, requireDatabase());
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
  const result = await advanceSeasonWeek(requireDatabase(), {
    seasonId: typeof req.body.seasonId === 'string' ? req.body.seasonId : undefined,
    week: parseRequestedWeek(req.body.week),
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
  const { seasonId } = req.body;
  const result = await resetLeagueSeason(requireDatabase(), {
    seasonId: typeof seasonId === 'string' ? seasonId : undefined,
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
