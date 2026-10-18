/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  teams,
  seasons,
  games,
  teamGameStats,
  players,
  plays,
} from '@endzone/database/schema/schema';
import { StandingsCalculatorService } from '@endzone/league/domains/standings/standingsCalculatorService';
import { winPercentage } from '@endzone/league/domains/standings/winPercentage';
import { DrizzleGameRepository } from '@endzone/league/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@endzone/league/repositories/season/drizzleSeasonRepository';
import { DrizzlePlayerStatsRepository } from '@endzone/league/repositories/stats/drizzlePlayerStatsRepository';
import { DrizzleTeamStatsRepository } from '@endzone/league/repositories/stats/drizzleTeamStatsRepository';
import { IPlayerStatsRepository } from '@endzone/league/repositories/stats/iPlayerStatsRepository';
import { ITeamStatsRepository } from '@endzone/league/repositories/stats/iTeamStatsRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';
import { TeamStatsService } from '@endzone/league/services/stats/teamStatsService';
import { eq, desc, and, sql } from 'drizzle-orm';
import { Request, Response } from 'express';

import { getDatabase, initDatabase, requireDatabase } from '@/db/connection';
import { BadRequestError, NotFoundError } from '@/middleware/errorHandler';

/**
 * Helper function to get standings service instance
 */
function getStandingsCalculatorService(): StandingsCalculatorService {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  const teamRepo = new DrizzleTeamRepository(db);
  const seasonRepo = new DrizzleSeasonRepository(db);
  const gameRepo = new DrizzleGameRepository(db);

  return new StandingsCalculatorService(teamRepo, seasonRepo, gameRepo);
}

/**
 * Helper function to get team stats repository instance
 */
function getTeamStatsRepository(): ITeamStatsRepository {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  return new DrizzleTeamStatsRepository(db);
}

/**
 * Helper function to get player stats repository instance
 */
function getPlayerStatsRepository(): IPlayerStatsRepository {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  return new DrizzlePlayerStatsRepository(db);
}

/**
 * Helper function to get team stats service instance
 */
function getTeamStatsService(): TeamStatsService {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  const teamStatsRepository: ITeamStatsRepository = new DrizzleTeamStatsRepository(db);
  return new TeamStatsService(teamStatsRepository);
}

/**
 * Get all standings grouped by division
 * @route GET /api/standings
 */
export async function getStandings(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { seasonId } = req.query;

  // Get current or specified season
  const targetSeasonId = await resolveCurrentSeasonId(
    requireDatabase(),
    seasonId as string | undefined
  );

  if (!targetSeasonId) {
    throw BadRequestError('No season found');
  }

  // Use service to calculate standings for all divisions
  const service = getStandingsCalculatorService();
  const conferences: Array<'AFC' | 'NFC'> = ['AFC', 'NFC'];
  const divisions: Array<'North' | 'South' | 'East' | 'West'> = ['North', 'South', 'East', 'West'];

  const grouped: Record<string, Record<string, any[]>> = {
    AFC: { North: [], South: [], East: [], West: [] },
    NFC: { North: [], South: [], East: [], West: [] },
  };

  for (const conference of conferences) {
    for (const division of divisions) {
      const divisionStandings = await service.calculateDivisionStandings(
        targetSeasonId,
        conference,
        division
      );

      // Format to match original API response
      const conferenceGroup = grouped[conference];
      if (conferenceGroup) {
        conferenceGroup[division] = divisionStandings.map((standing) => ({
          teamId: standing.team.id,
          teamName: standing.team.name,
          teamCity: standing.team.city,
          abbreviation: standing.team.abbreviation,
          conference: standing.team.conference,
          division: standing.team.division,
          primaryColor: standing.team.primaryColor,
          secondaryColor: standing.team.secondaryColor,
          logoUrl: standing.team.logoUrl,
          wins: standing.wins,
          losses: standing.losses,
          ties: standing.ties,
          pointsFor: standing.pointsFor,
          pointsAgainst: standing.pointsAgainst,
          divisionRank: standing.divisionRank,
          conferenceRank: 0, // Will be calculated
        }));
      }
    }
  }

  res.json({
    success: true,
    data: {
      standings: grouped,
      seasonId: targetSeasonId,
    },
  });
}

/**
 * Get league rankings (all teams sorted by record)
 * @route GET /api/standings/rankings
 */
export async function getLeagueRankings(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { conference, limit } = req.query;
  const maxTeams = limit ? Number.parseInt(limit as string, 10) : 32;

  // Get current season
  const seasonId = await resolveCurrentSeasonId(requireDatabase());
  if (!seasonId) {
    throw BadRequestError('No season found');
  }

  // Use TeamStatsService to get league rankings
  const teamStatsService = getTeamStatsService();
  const allRankings = await teamStatsService.getLeagueRankings(seasonId);

  // Get team repository for team details
  const teamRepo = new DrizzleTeamRepository(db);

  // Combine team stats with team details
  const rankings = await Promise.all(
    allRankings.map(async (stat) => {
      const team = await teamRepo.findById(stat.teamId);
      if (!team) return null;

      return {
        teamId: team.id,
        teamName: team.name,
        teamCity: team.city,
        abbreviation: team.abbreviation,
        conference: team.conference,
        division: team.division,
        primaryColor: team.primaryColor,
        secondaryColor: team.secondaryColor,
        logoUrl: team.logoUrl,
        wins: stat.wins,
        losses: stat.losses,
        ties: stat.ties,
        pointsFor: stat.pointsFor,
        pointsAgainst: stat.pointsAgainst,
        conferenceRank: stat.conferenceRank,
      };
    })
  );

  // Filter out null values and apply conference filter
  let filteredRankings = rankings.filter((r) => r !== null) as Array<{
    teamId: string;
    teamName: string;
    teamCity: string;
    abbreviation: string;
    conference: string;
    division: string;
    primaryColor: string;
    secondaryColor: string;
    logoUrl: string | null;
    wins: number | null;
    losses: number | null;
    ties: number | null;
    pointsFor: number | null;
    pointsAgainst: number | null;
    conferenceRank: number | null;
  }>;

  if (conference) {
    filteredRankings = filteredRankings.filter((t) => t.conference === conference);
  }

  // Apply limit
  filteredRankings = filteredRankings.slice(0, maxTeams);

  res.json({
    success: true,
    data: {
      rankings: filteredRankings.map((team, index) => ({
        ...team,
        rank: index + 1,
        winPercentage:
          team.wins !== null && team.losses !== null
            ? (winPercentage(team.wins, team.losses, team.ties ?? 0) * 100).toFixed(1)
            : '0.0',
        pointDifferential:
          team.pointsFor !== null && team.pointsAgainst !== null
            ? team.pointsFor - team.pointsAgainst
            : 0,
      })),
      count: filteredRankings.length,
    },
  });
}

/**
 * Get team statistics
 * @route GET /api/standings/team/:teamId/stats
 */
export async function getTeamStats(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }
  const { seasonId, all } = req.query;

  const team = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);

  if (team.length === 0) {
    throw NotFoundError(`Team with ID '${teamId}' not found`);
  }

  let targetSeasonId = seasonId as string | undefined;

  if (!targetSeasonId && all !== 'true') {
    targetSeasonId = (await resolveCurrentSeasonId(requireDatabase())) ?? undefined;
  }

  // Use repository for team stats access
  const teamStatsRepo = getTeamStatsRepository();
  const stats = await teamStatsRepo.findByTeam(teamId);

  if (!targetSeasonId && stats.length > 0) {
    const firstStat = stats[0];
    if (firstStat) targetSeasonId = firstStat.seasonId;
  }

  // Get team's game stats (aggregated from games in the specified season)
  // Join with games table to filter by seasonId
  const gameStatsQuery = db
    .select({
      totalYards: sql<number>`COALESCE(SUM(${teamGameStats.totalYards}), 0)`.mapWith(Number),
      passingYards: sql<number>`COALESCE(SUM(${teamGameStats.passingYards}), 0)`.mapWith(Number),
      rushingYards: sql<number>`COALESCE(SUM(${teamGameStats.rushingYards}), 0)`.mapWith(Number),
      fieldGoalsMade: sql<number>`COALESCE(SUM(${teamGameStats.fieldGoalsMade}), 0)`.mapWith(
        Number
      ),
      fieldGoalsAttempted:
        sql<number>`COALESCE(SUM(${teamGameStats.fieldGoalsAttempted}), 0)`.mapWith(Number),
      turnovers: sql<number>`COALESCE(SUM(${teamGameStats.turnovers}), 0)`.mapWith(Number),
      firstDowns: sql<number>`COALESCE(SUM(${teamGameStats.firstDowns}), 0)`.mapWith(Number),
      thirdDownConversions:
        sql<number>`COALESCE(SUM(${teamGameStats.thirdDownConversions}), 0)`.mapWith(Number),
      thirdDownAttempts: sql<number>`COALESCE(SUM(${teamGameStats.thirdDownAttempts}), 0)`.mapWith(
        Number
      ),
      penalties: sql<number>`COALESCE(SUM(${teamGameStats.penalties}), 0)`.mapWith(Number),
      penaltyYards: sql<number>`COALESCE(SUM(${teamGameStats.penaltyYards}), 0)`.mapWith(Number),
      gamesPlayed: sql<number>`COUNT(DISTINCT ${teamGameStats.gameId})`.mapWith(Number),
    })
    .from(teamGameStats)
    .innerJoin(games, eq(teamGameStats.gameId, games.id))
    .where(
      targetSeasonId
        ? and(eq(teamGameStats.teamId, teamId), eq(games.seasonId, targetSeasonId))
        : eq(teamGameStats.teamId, teamId)
    );

  const gameStatsData = await gameStatsQuery;

  const aggregateStats = gameStatsData[0] || {
    totalYards: 0,
    passingYards: 0,
    rushingYards: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    turnovers: 0,
    firstDowns: 0,
    thirdDownConversions: 0,
    thirdDownAttempts: 0,
    penalties: 0,
    penaltyYards: 0,
    gamesPlayed: 0,
  };

  // Check if there are completed games but no stats
  const completedGamesForSeason = targetSeasonId
    ? await db
        .select({ count: sql<number>`COUNT(*)`.mapWith(Number) })
        .from(games)
        .where(
          and(
            eq(games.seasonId, targetSeasonId),
            eq(games.status, 'completed'),
            sql`(${games.homeTeamId} = ${teamId} OR ${games.awayTeamId} = ${teamId})`
          )
        )
    : [{ count: 0 }];

  const completedGamesCount = Number(completedGamesForSeason[0]?.count || 0);
  const hasCompletedGamesButNoStats = completedGamesCount > 0 && aggregateStats.gamesPlayed === 0;

  const teamRow = team[0];
  if (!teamRow) {
    throw NotFoundError(`Team with ID '${teamId}' not found`);
  }
  res.json({
    success: true,
    data: {
      team: teamRow,
      seasonStats: stats,
      aggregateStats,
      seasonId: targetSeasonId, // Include which season is being displayed
      note: hasCompletedGamesButNoStats
        ? `Team has ${completedGamesCount} completed game(s), but detailed stats are only tracked for games simulated after the latest update. New games will have full statistics.`
        : aggregateStats.gamesPlayed === 0
          ? 'No games played yet this season'
          : undefined,
    },
  });
}

/**
 * Get game plays for a specific game
 * @route GET /api/standings/game/:gameId/plays
 */
export async function getGamePlays(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { gameId } = req.params;
  if (!gameId) {
    throw BadRequestError('Game ID is required');
  }

  const playsData = await db
    .select({
      id: plays.id,
      gameId: plays.gameId,
      quarter: plays.quarter,
      time: plays.time,
      down: plays.down,
      distance: plays.distance,
      yardLine: plays.yardLine,
      playType: plays.playType,
      result: plays.result,
      yardsGained: plays.yardsGained,
      description: plays.description,
      teamId: plays.teamId,
      isScoring: plays.isScoring,
    })
    .from(plays)
    .where(eq(plays.gameId, gameId))
    // Plays are saved in game order; the clock text ("9:59" < "14:37") cannot sort them
    .orderBy(plays.sequence);

  res.json({
    success: true,
    data: playsData,
  });
}

/**
 * Get team games with play information
 * @route GET /api/standings/team/:teamId/games
 */
export async function getTeamGames(req: Request, res: Response): Promise<void> {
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

  const gamesData = await db
    .select({
      id: games.id,
      week: games.week,
      status: games.status,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
      homeTeamName: sql<string>`home_team.name`,
      awayTeamName: sql<string>`away_team.name`,
      homeTeamAbbr: sql<string>`home_team.abbreviation`,
      awayTeamAbbr: sql<string>`away_team.abbreviation`,
    })
    .from(games)
    .innerJoin(sql`${teams} as home_team`, eq(games.homeTeamId, sql`home_team.id`))
    .innerJoin(sql`${teams} as away_team`, eq(games.awayTeamId, sql`away_team.id`))
    .where(
      and(
        seasonId && typeof seasonId === 'string' ? eq(games.seasonId, seasonId) : sql`1=1`,
        sql`(${games.homeTeamId} = ${teamId} OR ${games.awayTeamId} = ${teamId})`
      )
    )
    .orderBy(games.week);

  // Get play counts for each game
  const gamesWithPlays = await Promise.all(
    gamesData.map(async (game) => {
      const playCount = await db
        .select({ count: sql<number>`COUNT(*)`.mapWith(Number) })
        .from(plays)
        .where(eq(plays.gameId, game.id));

      return {
        ...game,
        playCount: playCount[0]?.count || 0,
        isHomeGame: game.homeTeamId === teamId,
        opponentName: game.homeTeamId === teamId ? game.awayTeamName : game.homeTeamName,
        opponentAbbr: game.homeTeamId === teamId ? game.awayTeamAbbr : game.homeTeamAbbr,
        teamScore: game.homeTeamId === teamId ? game.homeScore : game.awayScore,
        opponentScore: game.homeTeamId === teamId ? game.awayScore : game.homeScore,
      };
    })
  );

  res.json({
    success: true,
    data: gamesWithPlays,
  });
}

/**
 * Get team record (wins, losses, ties)
 * @route GET /api/standings/team/:teamId/record
 */
export async function getTeamRecord(req: Request, res: Response): Promise<void> {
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

  const targetSeasonId = await resolveCurrentSeasonId(
    requireDatabase(),
    seasonId as string | undefined
  );

  // Use repository for team stats access
  const teamStatsRepo = getTeamStatsRepository();
  const recordRow = targetSeasonId
    ? await teamStatsRepo.findByTeamAndSeason(teamId, targetSeasonId)
    : null;

  res.json({
    success: true,
    data: {
      teamId,
      record: recordRow ?? { wins: 0, losses: 0, ties: 0, seasonId: targetSeasonId },
    },
  });
}

/**
 * Get player performance stats
 * @route GET /api/standings/players/stats
 */
export async function getPlayerStats(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId, position, sortBy, limit, seasonId: querySeasonId } = req.query;
  const maxPlayers = limit ? Number.parseInt(limit as string, 10) : 50;

  // Get current season or use query parameter
  const targetSeasonId = await resolveCurrentSeasonId(
    requireDatabase(),
    typeof querySeasonId === 'string' ? querySeasonId : undefined
  );

  if (!targetSeasonId) {
    throw BadRequestError('No season found');
  }

  // Build player query conditions
  const playerConditions: ReturnType<typeof eq>[] = [];
  if (teamId) {
    playerConditions.push(eq(players.teamId, teamId as string));
  }
  if (position && typeof position === 'string') {
    playerConditions.push(eq(players.position, position as any));
  }

  // Get players matching conditions
  const playersQuery = db
    .select()
    .from(players)
    .where(playerConditions.length > 0 ? and(...playerConditions) : sql`1=1`);

  // Get more players if sorting by stat
  const queryLimit =
    sortBy && typeof sortBy === 'string' ? Math.max(maxPlayers * 20, 200) : maxPlayers;
  const playersData = await (sortBy
    ? playersQuery.limit(queryLimit)
    : playersQuery.orderBy(desc(players.overallRating)).limit(queryLimit));

  // Get player stats using repository
  const playerStatsRepo = getPlayerStatsRepository();

  // Build enriched player data
  let enrichedPlayers = await Promise.all(
    playersData.map(async (player) => {
      const stats = await playerStatsRepo.findById(player.id, targetSeasonId!);
      const team = player.teamId
        ? await db.select().from(teams).where(eq(teams.id, player.teamId)).limit(1)
        : [];

      return {
        playerId: player.id,
        firstName: player.firstName,
        lastName: player.lastName,
        position: player.position,
        number: player.number,
        teamId: player.teamId,
        overallRating: player.overallRating,
        age: player.age,
        experience: player.experience,
        teamName: team[0]?.name ?? null,
        teamCity: team[0]?.city ?? null,
        teamAbbreviation: team[0]?.abbreviation ?? null,
        teamPrimaryColor: team[0]?.primaryColor ?? null,
        gamesPlayed: stats?.gamesPlayed ?? null,
        passingYards: stats?.passingYards ?? null,
        passingTouchdowns: stats?.passingTouchdowns ?? null,
        interceptions: stats?.interceptions ?? null,
        completions: stats?.completions ?? null,
        attempts: stats?.attempts ?? null,
        rushingYards: stats?.rushingYards ?? null,
        rushingTouchdowns: stats?.rushingTouchdowns ?? null,
        carries: stats?.carries ?? null,
        receivingYards: stats?.receivingYards ?? null,
        receivingTouchdowns: stats?.receivingTouchdowns ?? null,
        receptions: stats?.receptions ?? null,
        targets: stats?.targets ?? null,
        tackles: stats?.tackles ?? null,
        sacks: stats?.sacks ?? null,
        forcedFumbles: stats?.forcedFumbles ?? null,
        defensiveInterceptions: stats?.defensiveInterceptions ?? null,
        fieldGoalsMade: stats?.fieldGoalsMade ?? null,
        fieldGoalsAttempted: stats?.fieldGoalsAttempted ?? null,
      };
    })
  );

  // Apply sorting by stat if requested
  if (sortBy && typeof sortBy === 'string') {
    enrichedPlayers = enrichedPlayers
      .sort((a, b) => {
        const aVal = ((a as Record<string, unknown>)[sortBy] as number) || 0;
        const bVal = ((b as Record<string, unknown>)[sortBy] as number) || 0;
        return bVal - aVal;
      })
      .slice(0, maxPlayers);
  } else {
    enrichedPlayers = enrichedPlayers.slice(0, maxPlayers);
  }

  res.json({
    success: true,
    data: {
      players: enrichedPlayers,
      count: enrichedPlayers.length,
    },
  });
}

/**
 * Get historical game records
 * @route GET /api/standings/games
 */
export async function getGameRecords(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId, seasonId, week, status, opponentId, limit, offset } = req.query;
  const maxGames = limit ? Number.parseInt(limit as string, 10) : 20;
  const skipGames = offset ? Number.parseInt(offset as string, 10) : 0;

  const conditions: ReturnType<typeof eq>[] = [];

  if (seasonId) {
    conditions.push(eq(games.seasonId, seasonId as string));
  }
  if (week) {
    conditions.push(eq(games.week, Number.parseInt(week as string, 10)));
  }
  if (status) {
    conditions.push(
      eq(games.status, status as 'scheduled' | 'in_progress' | 'completed' | 'postponed')
    );
  }

  // Get games with team details
  const gameRecords = await db
    .select({
      gameId: games.id,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
      week: games.week,
      scheduledDate: games.scheduledDate,
      status: games.status,
      quarter: games.quarter,
      timeRemaining: games.timeRemaining,
      seasonId: games.seasonId,
    })
    .from(games)
    .where(conditions.length > 0 ? and(...conditions) : sql`1=1`)
    .orderBy(desc(games.scheduledDate), desc(games.week))
    .limit(maxGames)
    .offset(skipGames);

  // Enhance game records with team details
  const enhancedGames = await Promise.all(
    gameRecords.map(async (game) => {
      const homeTeam = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          logoUrl: teams.logoUrl,
        })
        .from(teams)
        .where(eq(teams.id, game.homeTeamId))
        .limit(1);

      const awayTeam = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          logoUrl: teams.logoUrl,
        })
        .from(teams)
        .where(eq(teams.id, game.awayTeamId))
        .limit(1);

      return {
        ...game,
        homeTeam: homeTeam[0] || null,
        awayTeam: awayTeam[0] || null,
      };
    })
  );

  // Filter by teamId or opponentId if specified
  let filteredGames = enhancedGames;
  if (teamId) {
    filteredGames = enhancedGames.filter((g) => g.homeTeamId === teamId || g.awayTeamId === teamId);
  }
  if (opponentId && teamId) {
    filteredGames = enhancedGames.filter(
      (g) =>
        (g.homeTeamId === teamId && g.awayTeamId === opponentId) ||
        (g.awayTeamId === teamId && g.homeTeamId === opponentId)
    );
  }

  res.json({
    success: true,
    data: {
      games: filteredGames,
      count: filteredGames.length,
      pagination: {
        limit: maxGames,
        offset: skipGames,
      },
    },
  });
}

/**
 * Compare two teams head-to-head
 * @route GET /api/standings/compare/:teamId1/:teamId2
 */
export async function compareTeams(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId1, teamId2 } = req.params;
  if (!teamId1 || !teamId2) {
    throw BadRequestError('Both team IDs are required');
  }

  const team1 = await db.select().from(teams).where(eq(teams.id, teamId1)).limit(1);
  const team2 = await db.select().from(teams).where(eq(teams.id, teamId2)).limit(1);

  if (team1.length === 0) {
    throw NotFoundError(`Team with ID '${teamId1}' not found`);
  }
  if (team2.length === 0) {
    throw NotFoundError(`Team with ID '${teamId2}' not found`);
  }

  const seasonId = await resolveCurrentSeasonId(requireDatabase());

  // Use repository for team stats access
  const teamStatsRepo = getTeamStatsRepository();
  const team1Stats = seasonId ? await teamStatsRepo.findByTeamAndSeason(teamId1, seasonId) : null;
  const team2Stats = seasonId ? await teamStatsRepo.findByTeamAndSeason(teamId2, seasonId) : null;

  // Get head-to-head games
  const headToHead = await db
    .select()
    .from(games)
    .where(
      sql`(${games.homeTeamId} = ${teamId1} AND ${games.awayTeamId} = ${teamId2}) OR (${games.homeTeamId} = ${teamId2} AND ${games.awayTeamId} = ${teamId1})`
    )
    .orderBy(desc(games.scheduledDate));

  // Calculate head-to-head record
  let team1Wins = 0;
  let team2Wins = 0;
  let ties = 0;

  for (const game of headToHead) {
    if (game.status === 'completed') {
      if (game.homeScore > game.awayScore) {
        if (game.homeTeamId === teamId1) team1Wins++;
        else team2Wins++;
      } else if (game.awayScore > game.homeScore) {
        if (game.awayTeamId === teamId1) team1Wins++;
        else team2Wins++;
      } else {
        ties++;
      }
    }
  }

  const team1Row = team1[0];
  const team2Row = team2[0];
  if (!team1Row || !team2Row) {
    throw NotFoundError('Team not found');
  }
  res.json({
    success: true,
    data: {
      team1: {
        ...team1Row,
        stats: team1Stats,
      },
      team2: {
        ...team2Row,
        stats: team2Stats,
      },
      headToHead: {
        team1Wins,
        team2Wins,
        ties,
        games: headToHead.slice(0, 10), // Last 10 games
      },
    },
  });
}

/**
 * Get all available seasons
 * @route GET /api/standings/seasons
 */
export async function getSeasons(_req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const allSeasons = await db.select().from(seasons).orderBy(desc(seasons.year));

  res.json({
    success: true,
    data: {
      seasons: allSeasons,
      count: allSeasons.length,
    },
  });
}
