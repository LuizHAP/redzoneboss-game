import { Request, Response, NextFunction } from 'express';
import { eq, desc, and, sql } from 'drizzle-orm';
import { getDatabase, initDatabase } from '@/db/connection';
import { teams, teamStats, seasons, games, teamGameStats, players, playerStats, plays } from '@/db/schema';
import { NotFoundError } from '@/middleware/errorHandler';

/**
 * Standings Controller
 * Handles standings and analytics related endpoints for the API
 */
export class StandingsController {
  /**
   * Get all standings grouped by division
   * @route GET /api/standings
   */
  static getStandings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { seasonId } = req.query;

      // Get current or specified season
      let targetSeasonId = seasonId as string | undefined;

      if (!targetSeasonId) {
        const currentSeason = await db
          .select()
          .from(seasons)
          .orderBy(desc(seasons.year))
          .limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

      // Get all teams with their stats
      const standingsData = await db
        .select({
          teamId: teams.id,
          teamName: teams.name,
          teamCity: teams.city,
          abbreviation: teams.abbreviation,
          conference: teams.conference,
          division: teams.division,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          logoUrl: teams.logoUrl,
          wins: teamStats.wins,
          losses: teamStats.losses,
          ties: teamStats.ties,
          pointsFor: teamStats.pointsFor,
          pointsAgainst: teamStats.pointsAgainst,
          divisionRank: teamStats.divisionRank,
          conferenceRank: teamStats.conferenceRank,
        })
        .from(teams)
        .leftJoin(
          teamStats,
          and(
            eq(teams.id, teamStats.teamId),
            targetSeasonId ? eq(teamStats.seasonId, targetSeasonId) : sql`1=1`
          )
        )
        .orderBy(teams.conference, teams.division, desc(teamStats.wins), teamStats.losses, desc(teamStats.pointsFor));

      // Group by conference and division
      const grouped: Record<string, Record<string, typeof standingsData>> = {
        AFC: { North: [], South: [], East: [], West: [] },
        NFC: { North: [], South: [], East: [], West: [] },
      };

      for (const team of standingsData) {
        if (grouped[team.conference] && grouped[team.conference][team.division]) {
          grouped[team.conference][team.division].push(team);
        }
      }

      res.json({
        success: true,
        data: {
          standings: grouped,
          seasonId: targetSeasonId,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get league rankings (all teams sorted by record)
   * @route GET /api/standings/rankings
   */
  static getLeagueRankings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { conference, limit } = req.query;
      const maxTeams = limit ? Number.parseInt(limit as string, 10) : 32;

      // Get current season
      const currentSeason = await db
        .select()
        .from(seasons)
        .orderBy(desc(seasons.year))
        .limit(1);

      const seasonId = currentSeason[0]?.id;

      const query = db
        .select({
          teamId: teams.id,
          teamName: teams.name,
          teamCity: teams.city,
          abbreviation: teams.abbreviation,
          conference: teams.conference,
          division: teams.division,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          logoUrl: teams.logoUrl,
          wins: teamStats.wins,
          losses: teamStats.losses,
          ties: teamStats.ties,
          pointsFor: teamStats.pointsFor,
          pointsAgainst: teamStats.pointsAgainst,
          conferenceRank: teamStats.conferenceRank,
        })
        .from(teams)
        .leftJoin(
          teamStats,
          and(
            eq(teams.id, teamStats.teamId),
            seasonId ? eq(teamStats.seasonId, seasonId) : sql`1=1`
          )
        )
        .orderBy(desc(teamStats.wins), teamStats.losses, desc(teamStats.pointsFor))
        .limit(maxTeams);

      const rankings = await query;

      // Filter by conference if specified
      const filteredRankings = conference
        ? rankings.filter((t) => t.conference === conference)
        : rankings;

      res.json({
        success: true,
        data: {
          rankings: filteredRankings.map((team, index) => ({
            ...team,
            rank: index + 1,
            winPercentage:
              team.wins !== null && team.losses !== null
                ? (
                    (team.wins / (team.wins + team.losses + (team.ties || 0))) *
                    100
                  ).toFixed(1)
                : '0.0',
            pointDifferential:
              team.pointsFor !== null && team.pointsAgainst !== null
                ? team.pointsFor - team.pointsAgainst
                : 0,
          })),
          count: filteredRankings.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get team statistics
   * @route GET /api/standings/team/:teamId/stats
   */
  static getTeamStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { teamId } = req.params;
      const { seasonId, all } = req.query;

      // Get team info
      const team = await db
        .select()
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Determine target seasonId
      let targetSeasonId = seasonId as string | undefined;

      // If no seasonId provided and not requesting all seasons, use current season
      if (!targetSeasonId && all !== 'true') {
        const currentSeason = await db
          .select()
          .from(seasons)
          .orderBy(desc(seasons.year))
          .limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

      const statsQuery = db
        .select()
        .from(teamStats)
        .where(eq(teamStats.teamId, teamId))
        .orderBy(desc(teamStats.seasonId));

      const stats = await statsQuery;

      // Use the targetSeasonId we already determined for aggregate stats
      // If not set and we have stats, use the most recent season from the stats
      if (!targetSeasonId && stats.length > 0) {
        targetSeasonId = stats[0].seasonId; // First element is most recent due to orderBy desc
      }

      // Get team's game stats (aggregated from games in the specified season)
      // Join with games table to filter by seasonId
      const gameStatsQuery = db
        .select({
          totalYards: sql<number>`COALESCE(SUM(${teamGameStats.totalYards}), 0)`,
          passingYards: sql<number>`COALESCE(SUM(${teamGameStats.passingYards}), 0)`,
          rushingYards: sql<number>`COALESCE(SUM(${teamGameStats.rushingYards}), 0)`,
          fieldGoalsMade: sql<number>`COALESCE(SUM(${teamGameStats.fieldGoalsMade}), 0)`,
          fieldGoalsAttempted: sql<number>`COALESCE(SUM(${teamGameStats.fieldGoalsAttempted}), 0)`,
          turnovers: sql<number>`COALESCE(SUM(${teamGameStats.turnovers}), 0)`,
          firstDowns: sql<number>`COALESCE(SUM(${teamGameStats.firstDowns}), 0)`,
          thirdDownConversions: sql<number>`COALESCE(SUM(${teamGameStats.thirdDownConversions}), 0)`,
          thirdDownAttempts: sql<number>`COALESCE(SUM(${teamGameStats.thirdDownAttempts}), 0)`,
          penalties: sql<number>`COALESCE(SUM(${teamGameStats.penalties}), 0)`,
          penaltyYards: sql<number>`COALESCE(SUM(${teamGameStats.penaltyYards}), 0)`,
          gamesPlayed: sql<number>`COUNT(DISTINCT ${teamGameStats.gameId})`,
        })
        .from(teamGameStats)
        .innerJoin(games, eq(teamGameStats.gameId, games.id))
        .where(
          targetSeasonId
            ? and(
                eq(teamGameStats.teamId, teamId),
                eq(games.seasonId, targetSeasonId)
              )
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
            .select({ count: sql<number>`COUNT(*)` })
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

      res.json({
        success: true,
        data: {
          team: team[0],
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get game plays for a specific game
   * @route GET /api/standings/game/:gameId/plays
   */
  static getGamePlays = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { gameId } = req.params;

      // Get plays for this game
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
        .orderBy(plays.quarter, plays.time);

      res.json({
        success: true,
        data: playsData,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get team games with play information
   * @route GET /api/standings/team/:teamId/games
   */
  static getTeamGames = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { teamId } = req.params;
      const { seasonId } = req.query;

      // Get team's games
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
            seasonId ? eq(games.seasonId, seasonId as string) : sql`1=1`,
            sql`(${games.homeTeamId} = ${teamId} OR ${games.awayTeamId} = ${teamId})`
          )
        )
        .orderBy(games.week);

      // Get play counts for each game
      const gamesWithPlays = await Promise.all(
        gamesData.map(async (game) => {
          const playCount = await db
            .select({ count: sql<number>`COUNT(*)` })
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get team record (wins, losses, ties)
   * @route GET /api/standings/team/:teamId/record
   */
  static getTeamRecord = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { teamId } = req.params;
      const { seasonId } = req.query;

      let targetSeasonId = seasonId as string | undefined;

      if (!targetSeasonId) {
        const currentSeason = await db
          .select()
          .from(seasons)
          .orderBy(desc(seasons.year))
          .limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

      const recordQuery = db
        .select({
          wins: teamStats.wins,
          losses: teamStats.losses,
          ties: teamStats.ties,
          seasonId: teamStats.seasonId,
        })
        .from(teamStats)
        .where(
          and(
            eq(teamStats.teamId, teamId),
            targetSeasonId ? eq(teamStats.seasonId, targetSeasonId) : sql`1=1`
          )
        )
        .limit(1);

      const record = await recordQuery;

      res.json({
        success: true,
        data: {
          teamId,
          record: record[0] || { wins: 0, losses: 0, ties: 0, seasonId: targetSeasonId },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get player performance stats
   * @route GET /api/standings/players/stats
   */
  static getPlayerStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { teamId, position, sortBy, limit, seasonId: querySeasonId } = req.query;
      const maxPlayers = limit ? Number.parseInt(limit as string, 10) : 50;

      const baseConditions: ReturnType<typeof eq>[] = [];

      if (teamId) {
        baseConditions.push(eq(players.teamId, teamId as string));
      }

      if (position && typeof position === 'string') {
        baseConditions.push(eq(players.position, position as any));
      }

      // Get current season or use query parameter
      let targetSeasonId: string | undefined;
      if (querySeasonId && typeof querySeasonId === 'string') {
        targetSeasonId = querySeasonId;
      } else {
        const currentSeason = await db
          .select()
          .from(seasons)
          .orderBy(desc(seasons.year))
          .limit(1);
        targetSeasonId = currentSeason[0]?.id;
      }

      // Build the base query
      const baseQuery = db
        .select({
          playerId: players.id,
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
          number: players.number,
          teamId: players.teamId,
          overallRating: players.overallRating,
          age: players.age,
          experience: players.experience,
          teamName: teams.name,
          teamCity: teams.city,
          teamAbbreviation: teams.abbreviation,
          teamPrimaryColor: teams.primaryColor,
          gamesPlayed: playerStats.gamesPlayed,
          passingYards: playerStats.passingYards,
          passingTouchdowns: playerStats.passingTouchdowns,
          interceptions: playerStats.interceptions,
          completions: playerStats.completions,
          attempts: playerStats.attempts,
          rushingYards: playerStats.rushingYards,
          rushingTouchdowns: playerStats.rushingTouchdowns,
          carries: playerStats.carries,
          receivingYards: playerStats.receivingYards,
          receivingTouchdowns: playerStats.receivingTouchdowns,
          receptions: playerStats.receptions,
          targets: playerStats.targets,
          tackles: playerStats.tackles,
          sacks: playerStats.sacks,
          forcedFumbles: playerStats.forcedFumbles,
          defensiveInterceptions: playerStats.defensiveInterceptions,
          fieldGoalsMade: playerStats.fieldGoalsMade,
          fieldGoalsAttempted: playerStats.fieldGoalsAttempted,
        })
        .from(players)
        .leftJoin(teams, eq(players.teamId, teams.id))
        .leftJoin(
          playerStats,
          and(
            eq(players.id, playerStats.playerId),
            targetSeasonId ? eq(playerStats.seasonId, targetSeasonId) : sql`1=1`
          )
        )
        .where(baseConditions.length > 0 ? and(...baseConditions) : sql`1=1`);

      // Get players data - if sorting by stat, get more players first
      const queryLimit = sortBy && typeof sortBy === 'string' ? Math.max(maxPlayers * 20, 200) : maxPlayers;
      const query = sortBy && typeof sortBy === 'string'
        ? baseQuery.limit(queryLimit)  // Don't pre-sort by rating when sorting by stat
        : baseQuery.orderBy(desc(players.overallRating)).limit(queryLimit);
      const playerData = await query;

      // Apply sorting by stat if requested
      const finalPlayerData = sortBy && typeof sortBy === 'string'
        ? playerData
            .sort((a, b) => {
              const aVal = (a as Record<string, unknown>)[sortBy] as number || 0;
              const bVal = (b as Record<string, unknown>)[sortBy] as number || 0;
              return bVal - aVal;
            })
            .slice(0, maxPlayers)
        : playerData.slice(0, maxPlayers);

      res.json({
        success: true,
        data: {
          players: finalPlayerData,
          count: finalPlayerData.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get historical game records
   * @route GET /api/standings/games
   */
  static getGameRecords = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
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
        conditions.push(eq(games.status, status as 'scheduled' | 'in_progress' | 'completed' | 'postponed'));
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
        filteredGames = enhancedGames.filter(
          (g) => g.homeTeamId === teamId || g.awayTeamId === teamId
        );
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Compare two teams head-to-head
   * @route GET /api/standings/compare/:teamId1/:teamId2
   */
  static compareTeams = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { teamId1, teamId2 } = req.params;

      // Get both teams
      const team1 = await db.select().from(teams).where(eq(teams.id, teamId1)).limit(1);
      const team2 = await db.select().from(teams).where(eq(teams.id, teamId2)).limit(1);

      if (team1.length === 0) {
        throw NotFoundError(`Team with ID '${teamId1}' not found`);
      }
      if (team2.length === 0) {
        throw NotFoundError(`Team with ID '${teamId2}' not found`);
      }

      // Get current season
      const currentSeason = await db
        .select()
        .from(seasons)
        .orderBy(desc(seasons.year))
        .limit(1);

      const seasonId = currentSeason[0]?.id;

      // Get stats for both teams
      const team1Stats = await db
        .select()
        .from(teamStats)
        .where(
          and(
            eq(teamStats.teamId, teamId1),
            seasonId ? eq(teamStats.seasonId, seasonId) : sql`1=1`
          )
        )
        .limit(1);

      const team2Stats = await db
        .select()
        .from(teamStats)
        .where(
          and(
            eq(teamStats.teamId, teamId2),
            seasonId ? eq(teamStats.seasonId, seasonId) : sql`1=1`
          )
        )
        .limit(1);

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

      res.json({
        success: true,
        data: {
          team1: {
            ...team1[0],
            stats: team1Stats[0] || null,
          },
          team2: {
            ...team2[0],
            stats: team2Stats[0] || null,
          },
          headToHead: {
            team1Wins,
            team2Wins,
            ties,
            games: headToHead.slice(0, 10), // Last 10 games
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get all available seasons
   * @route GET /api/standings/seasons
   */
  static getSeasons = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const allSeasons = await db
        .select()
        .from(seasons)
        .orderBy(desc(seasons.year));

      res.json({
        success: true,
        data: {
          seasons: allSeasons,
          count: allSeasons.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default StandingsController;
