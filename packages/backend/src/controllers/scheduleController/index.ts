import { Request, Response, NextFunction } from 'express';
import { eq, and, desc, sql, or } from 'drizzle-orm';
import { getDatabase, initDatabase } from '@/db/connection';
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
  players,
} from '@/db/schema';
import type { Team } from '@/db/schema/teams';
import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';
import { v4 as uuidv4 } from 'uuid';
import {
  backgroundGameSimulation,
  type SimulationSpeed,
} from '@/services/backgroundGameSimulation';
import { simulateGameQuick, recalculateSeasonStats } from '@/simulation/SimulationService';

/**
 * Schedule Controller
 * Handles season schedule generation, playoff bracket, and game management
 */
export class ScheduleController {
  /**
   * Internal logic for generating schedule (reusable)
   */
  static async generateScheduleLogic(
    db: ReturnType<typeof getDatabase>,
    seasonId: string,
    startDate?: string
  ): Promise<{ gamesGenerated: number; teamsScheduled: number; weeks: number }> {
    if (!db) {
      throw new Error('Database not available');
    }

    // Get all teams grouped by division and conference
    const allTeams = await db.select().from(teams);

    if (allTeams.length !== 32) {
      throw BadRequestError('Expected 32 teams to generate schedule');
    }

    // Group teams by conference and division
    const teamsByDivision: Record<string, Record<string, typeof allTeams>> = {
      AFC: { North: [], South: [], East: [], West: [] },
      NFC: { North: [], South: [], East: [], West: [] },
    };

    allTeams.forEach((team: Team) => {
      teamsByDivision[team.conference][team.division].push(team);
    });

    // Generate 16 games per team following NFL-style scheduling
    const generatedGames: Array<{
      id: string;
      homeTeamId: string;
      awayTeamId: string;
      stadiumId: string;
      seasonId: string;
      scheduledDate: string;
      week: number;
      status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
      homeScore: number;
      awayScore: number;
      quarter: number;
      timeRemaining: string;
      createdAt: string;
      updatedAt: string;
    }> = [];

    const matchups: Set<string> = new Set();
    const teamGamesCount: Record<string, number> = {};
    const teamHomeGames: Record<string, number> = {};
    const teamWeekSchedule: Record<string, Set<number>> = {};

    // Initialize counters
    allTeams.forEach((team: Team) => {
      teamGamesCount[team.id] = 0;
      teamHomeGames[team.id] = 0;
      teamWeekSchedule[team.id] = new Set();
    });

    // Helper to create a game
    const createGame = (
      homeTeam: (typeof allTeams)[0],
      awayTeam: (typeof allTeams)[0],
      week: number
    ) => {
      const matchupKey = [homeTeam.id, awayTeam.id].sort().join('-');
      if (matchups.has(matchupKey)) {
        console.log(
          `[ScheduleGenerator] Skipping duplicate matchup: ${awayTeam.abbreviation} vs ${homeTeam.abbreviation}`
        );
        return false;
      }
      if (teamGamesCount[homeTeam.id] >= 16 || teamGamesCount[awayTeam.id] >= 16) {
        console.log(
          `[ScheduleGenerator] Team game limit reached for ${homeTeam.abbreviation} or ${awayTeam.abbreviation}`
        );
        return false;
      }
      if (teamWeekSchedule[homeTeam.id].has(week) || teamWeekSchedule[awayTeam.id].has(week)) {
        console.log(
          `[ScheduleGenerator] Team already scheduled for week ${week}: ${homeTeam.abbreviation} or ${awayTeam.abbreviation}`
        );
        return false;
      }

      matchups.add(matchupKey);
      teamGamesCount[homeTeam.id]++;
      teamGamesCount[awayTeam.id]++;
      teamHomeGames[homeTeam.id]++;
      teamWeekSchedule[homeTeam.id].add(week);
      teamWeekSchedule[awayTeam.id].add(week);

      const baseDate = startDate ? new Date(startDate) : new Date();
      const gameDate = new Date(baseDate);
      gameDate.setDate(gameDate.getDate() + (week - 1) * 7);

      const now = new Date().toISOString();

      const gameId = uuidv4();
      console.log(
        `[ScheduleGenerator] ✅ Creating game ${gameId}: ${awayTeam.abbreviation} @ ${homeTeam.abbreviation} - Week ${week}`
      );

      generatedGames.push({
        id: gameId,
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        stadiumId: homeTeam.stadiumId,
        seasonId,
        scheduledDate: gameDate.toISOString(),
        week,
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
        quarter: 0,
        timeRemaining: '15:00',
        createdAt: now,
        updatedAt: now,
      });

      return true;
    };

    // Schedule games week by week

    // 1. Division games (6 games per team - play each division rival twice)
    for (const conference of ['AFC', 'NFC']) {
      for (const division of ['North', 'South', 'East', 'West']) {
        const divisionTeams = teamsByDivision[conference][division];
        // Each team plays every other team in division twice (home and away)
        for (let i = 0; i < divisionTeams.length; i++) {
          for (let j = i + 1; j < divisionTeams.length; j++) {
            // Find available weeks
            for (let week = 1; week <= 17; week++) {
              if (createGame(divisionTeams[i], divisionTeams[j], week)) {
                break;
              }
            }
            for (let week = 1; week <= 17; week++) {
              if (createGame(divisionTeams[j], divisionTeams[i], week)) {
                break;
              }
            }
          }
        }
      }
    }

    // 2. Conference games (4 games - play one other division in conference)
    const divisionPairings = [
      ['North', 'South'],
      ['East', 'West'],
    ];

    for (const conference of ['AFC', 'NFC']) {
      for (const [div1, div2] of divisionPairings) {
        const division1Teams = teamsByDivision[conference][div1];
        const division2Teams = teamsByDivision[conference][div2];

        for (let i = 0; i < 4; i++) {
          const team1 = division1Teams[i];
          const team2 = division2Teams[i];

          for (let week = 1; week <= 17; week++) {
            if (createGame(team1, team2, week)) break;
          }
        }
      }
    }

    // 3. Inter-conference games (4 games - play one NFC division)
    const interConferencePairings = [
      { afc: 'North', nfc: 'North' },
      { afc: 'South', nfc: 'South' },
      { afc: 'East', nfc: 'East' },
      { afc: 'West', nfc: 'West' },
    ];

    for (const { afc, nfc } of interConferencePairings) {
      const afcTeams = teamsByDivision['AFC'][afc];
      const nfcTeams = teamsByDivision['NFC'][nfc];

      for (let i = 0; i < 4; i++) {
        for (let week = 1; week <= 17; week++) {
          if (createGame(afcTeams[i], nfcTeams[i], week)) break;
        }
      }
    }

    // 4. Fill remaining games with intra-conference matchups
    for (const conference of ['AFC', 'NFC']) {
      const conferenceTeams = [
        ...teamsByDivision[conference]['North'],
        ...teamsByDivision[conference]['South'],
        ...teamsByDivision[conference]['East'],
        ...teamsByDivision[conference]['West'],
      ];

      for (let i = 0; i < conferenceTeams.length; i++) {
        for (let j = i + 1; j < conferenceTeams.length; j++) {
          const team1 = conferenceTeams[i];
          const team2 = conferenceTeams[j];

          // Skip if already played
          const matchupKey = [team1.id, team2.id].sort().join('-');
          if (matchups.has(matchupKey)) continue;

          // Balance home games
          const homeTeam = teamHomeGames[team1.id] <= teamHomeGames[team2.id] ? team1 : team2;
          const awayTeam = homeTeam === team1 ? team2 : team1;

          for (let week = 1; week <= 17; week++) {
            if (createGame(homeTeam, awayTeam, week)) break;
          }
        }
      }
    }

    // Insert all games
    if (generatedGames.length > 0) {
      await db.insert(games).values(generatedGames);
    }

    return {
      gamesGenerated: generatedGames.length,
      teamsScheduled: allTeams.length,
      weeks: 17,
    };
  }

  /**
   * Generate a 16-game regular season schedule for all teams
   * @route POST /api/schedule/generate
   */
  static generateSchedule = async (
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

      const { seasonId, startDate } = req.body;

      if (!seasonId) {
        throw BadRequestError('Season ID is required');
      }

      // Check if season exists
      const seasonResult = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);

      if (seasonResult.length === 0) {
        throw NotFoundError(`Season with ID '${seasonId}' not found`);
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
          `[ScheduleGenerator] Found ${existingGames.length} existing games for season ${seasonId}`
        );
        // Check for duplicate matchups in same week
        const existingMatchups = new Set();
        existingGames.forEach((game) => {
          const matchupKey = `${game.week}-${[game.homeTeamId, game.awayTeamId].sort().join('-')}`;
          if (existingMatchups.has(matchupKey)) {
            console.error(
              `[ScheduleGenerator] 🚨 DUPLICATE GAME FOUND: ${game.homeTeamId} vs ${game.awayTeamId} in week ${game.week}`
            );
          }
          existingMatchups.add(matchupKey);
        });
        console.warn(
          `[ScheduleGenerator] ⚠️  Regenerating schedule for season with existing games!`
        );
      }

      // Use the shared schedule generation logic
      const result = await ScheduleController.generateScheduleLogic(db, seasonId, startDate);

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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get schedule for a specific week
   * @route GET /api/schedule/week/:week
   */
  static getWeekSchedule = async (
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

      const { week } = req.params;
      const { seasonId } = req.query;

      const weekNumber = parseInt(week, 10);
      if (isNaN(weekNumber) || weekNumber < 1) {
        throw BadRequestError('Invalid week number');
      }

      // Build conditions
      const conditions = [eq(games.week, weekNumber)];

      if (seasonId) {
        conditions.push(eq(games.seasonId, seasonId as string));
      } else {
        // Get current season
        const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

        if (currentSeason.length > 0) {
          conditions.push(eq(games.seasonId, currentSeason[0].id));
        }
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get team schedule for the season
   * @route GET /api/schedule/team/:teamId
   */
  static getTeamSchedule = async (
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

      // Verify team exists
      const team = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Build season condition
      let seasonCondition;
      if (seasonId) {
        seasonCondition = eq(games.seasonId, seasonId as string);
      } else {
        const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

        if (currentSeason.length > 0) {
          seasonCondition = eq(games.seasonId, currentSeason[0].id);
        }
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

      res.json({
        success: true,
        data: {
          team: team[0],
          games: enhancedGames,
          record,
          totalGames: enhancedGames.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get playoff seeding/standings
   * @route GET /api/schedule/playoffs/seeding
   */
  static getPlayoffSeeding = async (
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
        const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

      if (!targetSeasonId) {
        throw NotFoundError('No season found');
      }

      // Get all teams with stats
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
        })
        .from(teams)
        .leftJoin(
          teamStats,
          and(eq(teams.id, teamStats.teamId), eq(teamStats.seasonId, targetSeasonId))
        )
        .orderBy(desc(teamStats.wins), desc(teamStats.pointsFor));

      // Group by conference
      const afcTeams = standingsData.filter((t) => t.conference === 'AFC');
      const nfcTeams = standingsData.filter((t) => t.conference === 'NFC');

      // Sort by wins and point differential
      const sortByRecord = (a: (typeof standingsData)[0], b: (typeof standingsData)[0]) => {
        const aWins = a.wins || 0;
        const bWins = b.wins || 0;
        if (bWins !== aWins) return bWins - aWins;

        const aPointDiff = (a.pointsFor || 0) - (a.pointsAgainst || 0);
        const bPointDiff = (b.pointsFor || 0) - (b.pointsAgainst || 0);
        return bPointDiff - aPointDiff;
      };

      afcTeams.sort(sortByRecord);
      nfcTeams.sort(sortByRecord);

      // Get division winners (4 per conference) and wild cards (3 per conference)
      const getDivisionWinners = (conferenceTeams: typeof standingsData) => {
        const divisions = ['North', 'South', 'East', 'West'];
        return divisions
          .map((division) => {
            const divisionTeams = conferenceTeams
              .filter((t) => t.division === division)
              .sort(sortByRecord);
            return divisionTeams[0];
          })
          .sort(sortByRecord);
      };

      const getWildCards = (
        conferenceTeams: typeof standingsData,
        divisionWinners: typeof standingsData
      ) => {
        const winnerIds = new Set(divisionWinners.map((t) => t.teamId));
        return conferenceTeams
          .filter((t) => !winnerIds.has(t.teamId))
          .sort(sortByRecord)
          .slice(0, 3);
      };

      const afcDivisionWinners = getDivisionWinners(afcTeams);
      const nfcDivisionWinners = getDivisionWinners(nfcTeams);
      const afcWildCards = getWildCards(afcTeams, afcDivisionWinners);
      const nfcWildCards = getWildCards(nfcTeams, nfcDivisionWinners);

      // Create seeding (1-7 for each conference)
      const createSeeding = (
        divisionWinners: typeof standingsData,
        wildCards: typeof standingsData
      ) => {
        return [
          ...divisionWinners.map((team, index) => ({
            ...team,
            seed: index + 1,
            type: 'division_winner',
          })),
          ...wildCards.map((team, index) => ({ ...team, seed: 5 + index, type: 'wild_card' })),
        ].sort((a, b) => a.seed - b.seed);
      };

      res.json({
        success: true,
        data: {
          seasonId: targetSeasonId,
          afc: {
            seeding: createSeeding(afcDivisionWinners, afcWildCards),
            divisionWinners: afcDivisionWinners,
            wildCards: afcWildCards,
          },
          nfc: {
            seeding: createSeeding(nfcDivisionWinners, nfcWildCards),
            divisionWinners: nfcDivisionWinners,
            wildCards: nfcWildCards,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Generate playoff bracket based on current standings
   * @route POST /api/schedule/playoffs/generate
   */
  static generatePlayoffBracket = async (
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

      const { seasonId } = req.body;

      if (!seasonId) {
        throw BadRequestError('Season ID is required');
      }

      // Get season
      const seasonResult = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);

      if (seasonResult.length === 0) {
        throw NotFoundError(`Season with ID '${seasonId}' not found`);
      }

      // Check if season should be in playoffs
      const season = seasonResult[0];
      if (season.status !== 'regular' && season.status !== 'playoffs') {
        throw BadRequestError('Season must be in regular or playoffs status to generate bracket');
      }

      // Get playoff seeding
      const standingsData = await db
        .select({
          teamId: teams.id,
          teamName: teams.name,
          abbreviation: teams.abbreviation,
          conference: teams.conference,
          division: teams.division,
          stadiumId: teams.stadiumId,
          wins: teamStats.wins,
          losses: teamStats.losses,
          pointsFor: teamStats.pointsFor,
          pointsAgainst: teamStats.pointsAgainst,
        })
        .from(teams)
        .leftJoin(teamStats, and(eq(teams.id, teamStats.teamId), eq(teamStats.seasonId, seasonId)))
        .orderBy(desc(teamStats.wins), desc(teamStats.pointsFor));

      const afcTeams = standingsData.filter((t) => t.conference === 'AFC');
      const nfcTeams = standingsData.filter((t) => t.conference === 'NFC');

      const sortByRecord = (a: (typeof standingsData)[0], b: (typeof standingsData)[0]) => {
        const aWins = a.wins || 0;
        const bWins = b.wins || 0;
        if (bWins !== aWins) return bWins - aWins;
        const aPointDiff = (a.pointsFor || 0) - (a.pointsAgainst || 0);
        const bPointDiff = (b.pointsFor || 0) - (b.pointsAgainst || 0);
        return bPointDiff - aPointDiff;
      };

      const getDivisionWinners = (conferenceTeams: typeof standingsData) => {
        const divisions = ['North', 'South', 'East', 'West'];
        return divisions
          .map((division) => {
            const divisionTeams = conferenceTeams
              .filter((t) => t.division === division)
              .sort(sortByRecord);
            return divisionTeams[0];
          })
          .sort(sortByRecord);
      };

      const getWildCards = (
        conferenceTeams: typeof standingsData,
        divisionWinners: typeof standingsData
      ) => {
        const winnerIds = new Set(divisionWinners.map((t) => t.teamId));
        return conferenceTeams
          .filter((t) => !winnerIds.has(t.teamId))
          .sort(sortByRecord)
          .slice(0, 3);
      };

      const afcDivisionWinners = getDivisionWinners(afcTeams);
      const nfcDivisionWinners = getDivisionWinners(nfcTeams);
      const afcWildCards = getWildCards(afcTeams, afcDivisionWinners);
      const nfcWildCards = getWildCards(nfcTeams, nfcDivisionWinners);

      const afcSeeding = [...afcDivisionWinners, ...afcWildCards];
      const nfcSeeding = [...nfcDivisionWinners, ...nfcWildCards];

      // Generate Wild Card Round games (Week 18)
      // #1 seed has bye
      // #2 vs #7, #3 vs #6, #4 vs #5
      const playoffGames: Array<{
        id: string;
        homeTeamId: string;
        awayTeamId: string;
        stadiumId: string;
        seasonId: string;
        scheduledDate: string;
        week: number;
        status: 'scheduled';
        homeScore: number;
        awayScore: number;
        quarter: number;
        timeRemaining: string;
        createdAt: string;
        updatedAt: string;
      }> = [];

      const now = new Date().toISOString();
      const baseDate = new Date();
      baseDate.setDate(baseDate.getDate() + 7); // Start playoffs next week

      // Wild Card Round (Week 18) - 6 games
      const wildCardMatchups = [
        { home: 1, away: 6 }, // #2 vs #7
        { home: 2, away: 5 }, // #3 vs #6
        { home: 3, away: 4 }, // #4 vs #5
      ];

      for (const conference of [
        { seeding: afcSeeding, name: 'AFC' },
        { seeding: nfcSeeding, name: 'NFC' },
      ]) {
        for (const matchup of wildCardMatchups) {
          const homeTeam = conference.seeding[matchup.home];
          const awayTeam = conference.seeding[matchup.away];

          if (homeTeam && awayTeam) {
            playoffGames.push({
              id: uuidv4(),
              homeTeamId: homeTeam.teamId,
              awayTeamId: awayTeam.teamId,
              stadiumId: homeTeam.stadiumId,
              seasonId,
              scheduledDate: baseDate.toISOString(),
              week: 18,
              status: 'scheduled',
              homeScore: 0,
              awayScore: 0,
              quarter: 0,
              timeRemaining: '15:00',
              createdAt: now,
              updatedAt: now,
            });
          }
        }
      }

      // Insert playoff games
      if (playoffGames.length > 0) {
        await db.insert(games).values(playoffGames);
      }

      // Update season to playoffs status
      await db
        .update(seasons)
        .set({ status: 'playoffs', currentWeek: 18, updatedAt: now })
        .where(eq(seasons.id, seasonId));

      res.json({
        success: true,
        data: {
          playoffGamesGenerated: playoffGames.length,
          afcSeeding: afcSeeding.map((t, i) => ({
            seed: i + 1,
            team: t.teamName,
            abbreviation: t.abbreviation,
          })),
          nfcSeeding: nfcSeeding.map((t, i) => ({
            seed: i + 1,
            team: t.teamName,
            abbreviation: t.abbreviation,
          })),
          message: 'Playoff bracket generated successfully. Wild Card Round games scheduled.',
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get playoff bracket
   * @route GET /api/schedule/playoffs/bracket
   */
  static getPlayoffBracket = async (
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

      let targetSeasonId = seasonId as string | undefined;

      if (!targetSeasonId) {
        const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Create or get current season
   * @route POST /api/schedule/season
   */
  static createSeason = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { year, name } = req.body;
      const seasonYear = year || new Date().getFullYear();
      const seasonName = name || `${seasonYear} NFL Season`;

      // Check if season already exists
      const existingSeason = await db
        .select()
        .from(seasons)
        .where(eq(seasons.year, seasonYear))
        .limit(1);

      if (existingSeason.length > 0) {
        res.json({
          success: true,
          data: {
            season: existingSeason[0],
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

      // Automatically set the newly created season as the current season
      const settings = await db
        .select()
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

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

      res.json({
        success: true,
        data: {
          season: newSeason[0],
          created: true,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get current season
   * @route GET /api/schedule/season/current
   *
   * Returns the current season based on game_settings.current_season_id.
   * If not set, falls back to the most recent season by year.
   */
  static getCurrentSeason = async (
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

      // First, check game_settings for the current season
      const settings = await db
        .select()
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

      let currentSeason = null;

      // If current season is set in game_settings, use that
      if (settings.length > 0 && settings[0].currentSeasonId) {
        const seasonResult = await db
          .select()
          .from(seasons)
          .where(eq(seasons.id, settings[0].currentSeasonId))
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

      // Get team stats for current season
      const seasonTeamStats = await db
        .select()
        .from(teamStats)
        .where(eq(teamStats.seasonId, currentSeason.id));

      // Get current week - use next scheduled week, not highest completed week
      const scheduledGames = await db
        .select({ week: games.week })
        .from(games)
        .where(and(eq(games.seasonId, currentSeason.id), eq(games.status, 'scheduled')))
        .orderBy(games.week)
        .limit(1);

      let currentWeek = 1;
      if (scheduledGames.length > 0) {
        // Use the next scheduled week
        currentWeek = scheduledGames[0].week;
      } else {
        // If no scheduled games, find the highest completed week and add 1
        const completedGames = await db
          .select({ week: games.week })
          .from(games)
          .where(and(eq(games.seasonId, currentSeason.id), eq(games.status, 'completed')))
          .orderBy(desc(games.week))
          .limit(1);

        if (completedGames.length > 0) {
          currentWeek = completedGames[0].week + 1;
        }
      }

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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Set current season
   * @route PUT /api/schedule/season/current
   *
   * Updates the game_settings to set which season is currently active.
   * This allows the user to manually select which season should be considered "current"
   * instead of always using the most recent season by year.
   */
  static setCurrentSeason = async (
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

      res.json({
        success: true,
        data: {
          season: season[0],
          message: `Current season set to ${season[0].name}`,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Helper function to format seconds to MM:SS format
   */
  static formatSeconds(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Helper function to save team game stats from frontend
   */
  static async saveTeamGameStatsFromFrontend(
    db: ReturnType<typeof getDatabase>,
    stats: Record<string, unknown>,
    gameId: string,
    _teamId: string
  ): Promise<void> {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const timeOfPossessionSeconds =
      typeof stats.timeOfPossessionSeconds === 'number' ? stats.timeOfPossessionSeconds : 0;
    const timeOfPossession = ScheduleController.formatSeconds(timeOfPossessionSeconds);

    await db
      .insert(teamGameStats)
      .values({
        id: uuidv4(),
        gameId,
        teamId: _teamId,
        totalYards: typeof stats.totalYards === 'number' ? stats.totalYards : 0,
        passingYards: typeof stats.passingYards === 'number' ? stats.passingYards : 0,
        rushingYards: typeof stats.rushingYards === 'number' ? stats.rushingYards : 0,
        passingTouchdowns:
          typeof stats.passingTouchdowns === 'number' ? stats.passingTouchdowns : 0,
        rushingTouchdowns:
          typeof stats.rushingTouchdowns === 'number' ? stats.rushingTouchdowns : 0,
        receivingTouchdowns:
          typeof stats.receivingTouchdowns === 'number' ? stats.receivingTouchdowns : 0,
        turnovers: typeof stats.turnovers === 'number' ? stats.turnovers : 0,
        timeOfPossession,
        firstDowns: typeof stats.firstDowns === 'number' ? stats.firstDowns : 0,
        thirdDownConversions:
          typeof stats.thirdDownConversions === 'number' ? stats.thirdDownConversions : 0,
        thirdDownAttempts:
          typeof stats.thirdDownAttempts === 'number' ? stats.thirdDownAttempts : 0,
        penalties: typeof stats.penalties === 'number' ? stats.penalties : 0,
        penaltyYards: typeof stats.penaltyYards === 'number' ? stats.penaltyYards : 0,
      })
      .onConflictDoNothing();
  }

  /**
   * Calculate and save player stats from saved plays (for live games)
   * NOTE: This now processes ALL plays, not just scoring plays, to match
   * the behavior of background games in backgroundGameSimulation.ts
   *
   * When playerId is missing from plays (frontend doesn't send it), this function
   * auto-assigns players based on playType and team.
   */
  static async calculateAndSavePlayerStatsFromPlays(
    db: ReturnType<typeof getDatabase>,
    gameId: string,
    homeTeamId: string,
    awayTeamId: string
  ): Promise<void> {
    if (!db) {
      throw new Error('Database not initialized');
    }

    // Get ALL plays for this game (not just scoring plays)
    // This matches the behavior of background games which track every play
    const allPlays = await db.select().from(plays).where(eq(plays.gameId, gameId));

    // Get players from both teams to auto-assign when playerId is missing
    const homePlayers = await db.select().from(players).where(eq(players.teamId, homeTeamId));

    const awayPlayers = await db.select().from(players).where(eq(players.teamId, awayTeamId));

    // Helper to get player by position from a team
    const getPlayerByPosition = (teamId: string, position: string): string | null => {
      const teamPlayers = teamId === homeTeamId ? homePlayers : awayPlayers;
      const player = teamPlayers.find((p) => p.position === position);
      return player?.id || null;
    };

    // Helper to get ALL players at a position, sorted by OVR
    const getPlayersByPosition = (
      teamId: string,
      position: string
    ): Array<{ id: string; ovr: number }> => {
      const teamPlayers = teamId === homeTeamId ? homePlayers : awayPlayers;
      return teamPlayers
        .filter((p) => p.position === position)
        .map((p) => ({ id: p.id, ovr: p.overallRating || 70 }))
        .sort((a, b) => b.ovr - a.ovr); // Sort by OVR descending
    };

    // Get starters for auto-assignment
    const homeQB = getPlayerByPosition(homeTeamId, 'QB');
    const homeRB1 = getPlayerByPosition(homeTeamId, 'RB');
    const homeWRs = getPlayersByPosition(homeTeamId, 'WR'); // Get ALL WRs
    const homeK = getPlayerByPosition(homeTeamId, 'K');
    const awayQB = getPlayerByPosition(awayTeamId, 'QB');
    const awayRB1 = getPlayerByPosition(awayTeamId, 'RB');
    const awayWRs = getPlayersByPosition(awayTeamId, 'WR'); // Get ALL WRs
    const awayK = getPlayerByPosition(awayTeamId, 'K');

    console.log(`[ScheduleController] Auto-assigning players for game ${gameId}:`);
    console.log(
      `  Home: QB=${homeQB}, RB=${homeRB1}, ${homeWRs.length} WRs (OVR: ${homeWRs.map((w) => w.ovr).join(', ')}), K=${homeK}`
    );
    console.log(
      `  Away: QB=${awayQB}, RB=${awayRB1}, ${awayWRs.length} WRs (OVR: ${awayWRs.map((w) => w.ovr).join(', ')}), K=${awayK}`
    );

    // Group stats by player with ALL stat fields initialized
    const playerStatsMap = new Map<
      string,
      {
        gamesPlayed: number;
        attempts: number;
        completions: number;
        passingYards: number;
        passingTouchdowns: number;
        interceptions: number;
        carries: number;
        rushingYards: number;
        rushingTouchdowns: number;
        targets: number;
        receptions: number;
        receivingYards: number;
        receivingTouchdowns: number;
        tackles: number;
        sacks: number;
        forcedFumbles: number;
        defensiveInterceptions: number;
        fieldGoalsAttempted: number;
        fieldGoalsMade: number;
        extraPointsAttempted: number;
        extraPointsMade: number;
      }
    >();

    for (const play of allPlays) {
      // Auto-assign player IDs if missing (frontend doesn't send them)
      let playerId = play.playerId as string | null;

      if (!playerId && play.teamId) {
        // Assign based on play type
        if (play.playType === 'field_goal' || play.playType === 'extra_point') {
          playerId = play.teamId === homeTeamId ? homeK : awayK;
        } else if (play.playType === 'pass') {
          playerId = play.teamId === homeTeamId ? homeQB : awayQB;
          // Also auto-assign receiver if missing - distribute among ALL WRs based on OVR
          if (!play.secondaryPlayerId) {
            const teamWRs = play.teamId === homeTeamId ? homeWRs : awayWRs;

            if (teamWRs.length > 0) {
              // Weighted random selection based on OVR
              // Higher OVR = higher chance to be selected
              const totalOVR = teamWRs.reduce((sum, wr) => sum + wr.ovr, 0);
              let random = Math.random() * totalOVR;
              let selectedWR = teamWRs[0];

              for (const wr of teamWRs) {
                random -= wr.ovr;
                if (random <= 0) {
                  selectedWR = wr;
                  break;
                }
              }

              const receiverId = selectedWR.id;

              if (!playerStatsMap.has(receiverId)) {
                playerStatsMap.set(receiverId, {
                  gamesPlayed: 1,
                  attempts: 0,
                  completions: 0,
                  passingYards: 0,
                  passingTouchdowns: 0,
                  interceptions: 0,
                  carries: 0,
                  rushingYards: 0,
                  rushingTouchdowns: 0,
                  targets: 0,
                  receptions: 0,
                  receivingYards: 0,
                  receivingTouchdowns: 0,
                  tackles: 0,
                  sacks: 0,
                  forcedFumbles: 0,
                  defensiveInterceptions: 0,
                  fieldGoalsAttempted: 0,
                  fieldGoalsMade: 0,
                  extraPointsAttempted: 0,
                  extraPointsMade: 0,
                });
              }
              const receiverStats = playerStatsMap.get(receiverId)!;
              const yardsGained = play.yardsGained || 0;
              const result = play.result || '';
              receiverStats.targets++;
              // Completions include complete, first_down, and touchdown
              if (result === 'complete' || result === 'first_down' || result === 'touchdown') {
                receiverStats.receptions++;
                receiverStats.receivingYards += yardsGained;
              }
              if (result === 'touchdown') {
                receiverStats.receivingTouchdowns++;
              }
            }
          }
        } else if (play.playType === 'run') {
          playerId = play.teamId === homeTeamId ? homeRB1 : awayRB1;
        }
      }

      // Skip if still no player ID (can't track stats without knowing who did it)
      if (!playerId) {
        console.log(
          `[ScheduleController] Skipping play ${play.id} - no player assignable for playType ${play.playType}`
        );
        continue;
      }

      if (!playerStatsMap.has(playerId)) {
        playerStatsMap.set(playerId, {
          gamesPlayed: 1,
          attempts: 0,
          completions: 0,
          passingYards: 0,
          passingTouchdowns: 0,
          interceptions: 0,
          carries: 0,
          rushingYards: 0,
          rushingTouchdowns: 0,
          targets: 0,
          receptions: 0,
          receivingYards: 0,
          receivingTouchdowns: 0,
          tackles: 0,
          sacks: 0,
          forcedFumbles: 0,
          defensiveInterceptions: 0,
          fieldGoalsAttempted: 0,
          fieldGoalsMade: 0,
          extraPointsAttempted: 0,
          extraPointsMade: 0,
        });
      }

      const stats = playerStatsMap.get(playerId)!;

      // Track stats based on play type and result
      const yardsGained = play.yardsGained || 0;
      const result = play.result || '';

      // Field goals
      if (play.playType === 'field_goal') {
        stats.fieldGoalsAttempted++;
        if (result === 'field_goal_good') {
          stats.fieldGoalsMade++;
        }
      }

      // Extra points
      if (play.playType === 'extra_point') {
        stats.extraPointsAttempted++;
        if (result === 'extra_point_good') {
          stats.extraPointsMade++;
        }
      }

      // Passing plays
      if (play.playType === 'pass') {
        stats.attempts++;
        // Passes that are complete, first_down, or touchdown all count as completions
        if (result === 'complete' || result === 'first_down' || result === 'touchdown') {
          stats.completions++;
          stats.passingYards += yardsGained;
        }
        if (result === 'touchdown') {
          stats.passingTouchdowns++;
        }
        if (result === 'interception') {
          stats.interceptions++;
        }

        // Track receiving stats for secondary player (target)
        if (play.secondaryPlayerId) {
          const targetId = play.secondaryPlayerId as string;
          if (!playerStatsMap.has(targetId)) {
            playerStatsMap.set(targetId, {
              gamesPlayed: 1,
              attempts: 0,
              completions: 0,
              passingYards: 0,
              passingTouchdowns: 0,
              interceptions: 0,
              carries: 0,
              rushingYards: 0,
              rushingTouchdowns: 0,
              targets: 0,
              receptions: 0,
              receivingYards: 0,
              receivingTouchdowns: 0,
              tackles: 0,
              sacks: 0,
              forcedFumbles: 0,
              defensiveInterceptions: 0,
              fieldGoalsAttempted: 0,
              fieldGoalsMade: 0,
              extraPointsAttempted: 0,
              extraPointsMade: 0,
            });
          }
          const targetStats = playerStatsMap.get(targetId)!;
          targetStats.targets++;
          // Completions include complete, first_down, and touchdown
          if (result === 'complete' || result === 'first_down' || result === 'touchdown') {
            targetStats.receptions++;
            targetStats.receivingYards += yardsGained;
          }
          if (result === 'touchdown') {
            targetStats.receivingTouchdowns++;
          }
        }
      }

      // Rushing plays
      if (play.playType === 'run') {
        stats.carries++;
        stats.rushingYards += yardsGained;
        if (result === 'touchdown') {
          stats.rushingTouchdowns++;
        }
      }

      // Defensive stats (sacks, interceptions, fumbles)
      if (result === 'sack') {
        // Primary player gets credit for sack
        stats.sacks++;
      }
      if (result === 'interception') {
        stats.defensiveInterceptions++;
      }
      if (result === 'fumble') {
        stats.forcedFumbles++;
      }
      if (result === 'tackle') {
        stats.tackles++;
      }
    }

    // Get current season
    const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

    const seasonId = currentSeason[0]?.id;
    if (!seasonId) return;

    // Save player stats
    for (const [playerId, stats] of playerStatsMap) {
      await db
        .insert(playerStats)
        .values({
          playerId,
          seasonId,
          gamesPlayed: stats.gamesPlayed,
          attempts: stats.attempts,
          completions: stats.completions,
          passingYards: stats.passingYards,
          passingTouchdowns: stats.passingTouchdowns,
          interceptions: stats.interceptions,
          carries: stats.carries,
          rushingYards: stats.rushingYards,
          rushingTouchdowns: stats.rushingTouchdowns,
          targets: stats.targets,
          receptions: stats.receptions,
          receivingYards: stats.receivingYards,
          receivingTouchdowns: stats.receivingTouchdowns,
          tackles: stats.tackles,
          sacks: stats.sacks,
          forcedFumbles: stats.forcedFumbles,
          defensiveInterceptions: stats.defensiveInterceptions,
          fieldGoalsAttempted: stats.fieldGoalsAttempted,
          fieldGoalsMade: stats.fieldGoalsMade,
          extraPointsAttempted: stats.extraPointsAttempted,
          extraPointsMade: stats.extraPointsMade,
        })
        .onConflictDoUpdate({
          target: [playerStats.playerId, playerStats.seasonId],
          set: {
            gamesPlayed: sql`${playerStats.gamesPlayed} + ${stats.gamesPlayed}`,
            attempts: sql`${playerStats.attempts} + ${stats.attempts}`,
            completions: sql`${playerStats.completions} + ${stats.completions}`,
            passingYards: sql`${playerStats.passingYards} + ${stats.passingYards}`,
            passingTouchdowns: sql`${playerStats.passingTouchdowns} + ${stats.passingTouchdowns}`,
            interceptions: sql`${playerStats.interceptions} + ${stats.interceptions}`,
            carries: sql`${playerStats.carries} + ${stats.carries}`,
            rushingYards: sql`${playerStats.rushingYards} + ${stats.rushingYards}`,
            rushingTouchdowns: sql`${playerStats.rushingTouchdowns} + ${stats.rushingTouchdowns}`,
            targets: sql`${playerStats.targets} + ${stats.targets}`,
            receptions: sql`${playerStats.receptions} + ${stats.receptions}`,
            receivingYards: sql`${playerStats.receivingYards} + ${stats.receivingYards}`,
            receivingTouchdowns: sql`${playerStats.receivingTouchdowns} + ${stats.receivingTouchdowns}`,
            tackles: sql`${playerStats.tackles} + ${stats.tackles}`,
            sacks: sql`${playerStats.sacks} + ${stats.sacks}`,
            forcedFumbles: sql`${playerStats.forcedFumbles} + ${stats.forcedFumbles}`,
            defensiveInterceptions: sql`${playerStats.defensiveInterceptions} + ${stats.defensiveInterceptions}`,
            fieldGoalsAttempted: sql`${playerStats.fieldGoalsAttempted} + ${stats.fieldGoalsAttempted}`,
            fieldGoalsMade: sql`${playerStats.fieldGoalsMade} + ${stats.fieldGoalsMade}`,
            extraPointsAttempted: sql`${playerStats.extraPointsAttempted} + ${stats.extraPointsAttempted}`,
            extraPointsMade: sql`${playerStats.extraPointsMade} + ${stats.extraPointsMade}`,
          },
        });
    }

    console.log(
      `[ScheduleController] Saved player stats for game ${gameId}: ${playerStatsMap.size} players`
    );
    for (const [playerId, stats] of playerStatsMap) {
      const statSummary = [];
      if (stats.fieldGoalsAttempted > 0)
        statSummary.push(`FG:${stats.fieldGoalsMade}/${stats.fieldGoalsAttempted}`);
      if (stats.extraPointsAttempted > 0)
        statSummary.push(`XP:${stats.extraPointsMade}/${stats.extraPointsAttempted}`);
      if (stats.attempts > 0)
        statSummary.push(`PASS:${stats.completions}/${stats.attempts} (${stats.passingYards}yds)`);
      if (stats.carries > 0) statSummary.push(`RUSH:${stats.carries} (${stats.rushingYards}yds)`);
      if (stats.receptions > 0)
        statSummary.push(`REC:${stats.receptions} (${stats.receivingYards}yds)`);
      console.log(`  Player ${playerId}: ${statSummary.join(', ') || 'no stats'}`);
    }
  }

  /**
   * Helper function to save plays from frontend
   */
  static async savePlaysFromFrontend(
    db: ReturnType<typeof getDatabase>,
    events: Array<Record<string, unknown>>,
    gameId: string,
    homeTeamId: string,
    awayTeamId: string
  ): Promise<void> {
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
  static saveLiveGameResult = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { gameId } = req.params;
      const { homeScore, awayScore, homeTeamStats, awayTeamStats, plays } = req.body;

      console.log(
        `[ScheduleController] 💾 Saving live game result for ${gameId}: ${homeScore}-${awayScore}`
      );

      const db = getDatabase();
      if (!db) {
        throw new Error('Database not initialized');
      }

      // Get team IDs from the game
      const gameData = await db
        .select({
          homeTeamId: games.homeTeamId,
          awayTeamId: games.awayTeamId,
        })
        .from(games)
        .where(eq(games.id, gameId))
        .limit(1);

      if (!gameData || gameData.length === 0) {
        throw new Error(`Game ${gameId} not found`);
      }

      // Update game with live results
      await db
        .update(games)
        .set({
          homeScore,
          awayScore,
          status: 'completed',
          quarter: 4,
          timeRemaining: '00:00',
          updatedAt: new Date().toISOString(),
        })
        .where(eq(games.id, gameId));

      // Save plays if provided
      console.log(`[ScheduleController] Received ${plays?.length || 0} plays for game ${gameId}`);
      if (plays && plays.length > 0) {
        console.log(`[ScheduleController] First play sample:`, JSON.stringify(plays[0], null, 2));
        await ScheduleController.savePlaysFromFrontend(
          db,
          plays,
          gameId,
          gameData[0].homeTeamId,
          gameData[0].awayTeamId
        );
        console.log(`[ScheduleController] ✅ Saved ${plays.length} plays for ${gameId}`);
      } else {
        console.warn(`[ScheduleController] ⚠️ No plays received for game ${gameId}`);
      }

      // Save team stats if provided
      if (homeTeamStats) {
        await ScheduleController.saveTeamGameStatsFromFrontend(
          db,
          homeTeamStats,
          gameId,
          gameData[0].homeTeamId
        );
        console.log(`[ScheduleController] Saved home team stats for ${gameId}`);
      }
      if (awayTeamStats) {
        await ScheduleController.saveTeamGameStatsFromFrontend(
          db,
          awayTeamStats,
          gameId,
          gameData[0].awayTeamId
        );
        console.log(`[ScheduleController] Saved away team stats for ${gameId}`);
      }

      // Calculate and save player stats from plays (for live games where player stats aren't sent)
      if (plays && plays.length > 0) {
        await ScheduleController.calculateAndSavePlayerStatsFromPlays(
          db,
          gameId,
          gameData[0].homeTeamId,
          gameData[0].awayTeamId
        );
        console.log(
          `[ScheduleController] Calculated and saved player stats from plays for ${gameId}`
        );
      }

      res.json({
        success: true,
        message: 'Live game result saved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Simulate game result
   * @route POST /api/schedule/game/:gameId/simulate
   */
  static simulateGame = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { gameId } = req.params;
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Advance season to next week
   * @route POST /api/schedule/advance-week
   */
  static advanceWeek = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { seasonId } = req.body;

      let targetSeasonId = seasonId;

      if (!targetSeasonId) {
        const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

      if (!targetSeasonId) {
        throw NotFoundError('No season found');
      }

      // Get season
      const seasonResult = await db
        .select()
        .from(seasons)
        .where(eq(seasons.id, targetSeasonId))
        .limit(1);

      if (seasonResult.length === 0) {
        throw NotFoundError('Season not found');
      }

      const season = seasonResult[0];
      const currentWeek = season.currentWeek || 1;

      // Stop background simulation for the current week and complete any in-progress games
      await backgroundGameSimulation.stopWeekSimulation(currentWeek);

      // Recalculate season stats to ensure everything is up-to-date before advancing
      // This catches any stats that weren't updated during background simulation
      await recalculateSeasonStats(targetSeasonId);

      // Complete any in-progress games from the current week
      const inProgressGames = await db
        .select()
        .from(games)
        .where(
          and(
            eq(games.seasonId, targetSeasonId),
            eq(games.week, currentWeek),
            eq(games.status, 'in_progress')
          )
        );

      for (const game of inProgressGames) {
        // Get final scores from the worker if available
        const workerStatus = await backgroundGameSimulation.getSimulationStatus(currentWeek);
        const worker = workerStatus.find((w) => w.gameId === game.id);

        if (worker) {
          // Use the final scores from the simulation
          await db
            .update(games)
            .set({
              status: 'completed',
              homeScore: worker.homeScore,
              awayScore: worker.awayScore,
              quarter: 4,
              timeRemaining: '00:00',
              updatedAt: new Date().toISOString(),
            })
            .where(eq(games.id, game.id));

          // Update team stats
          const homeWon = worker.homeScore > worker.awayScore;
          const awayWon = worker.awayScore > worker.homeScore;
          const tie = worker.homeScore === worker.awayScore;

          // Home team stats
          const homeStatsResult = await db
            .select()
            .from(teamStats)
            .where(
              and(eq(teamStats.teamId, game.homeTeamId), eq(teamStats.seasonId, targetSeasonId))
            )
            .limit(1);

          if (homeStatsResult.length > 0) {
            const stats = homeStatsResult[0];
            await db
              .update(teamStats)
              .set({
                wins: stats.wins + (homeWon ? 1 : 0),
                losses: stats.losses + (awayWon ? 1 : 0),
                ties: stats.ties + (tie ? 1 : 0),
                pointsFor: stats.pointsFor + worker.homeScore,
                pointsAgainst: stats.pointsAgainst + worker.awayScore,
                updatedAt: new Date().toISOString(),
              })
              .where(
                and(eq(teamStats.teamId, game.homeTeamId), eq(teamStats.seasonId, targetSeasonId))
              );
          }

          // Away team stats
          const awayStatsResult = await db
            .select()
            .from(teamStats)
            .where(
              and(eq(teamStats.teamId, game.awayTeamId), eq(teamStats.seasonId, targetSeasonId))
            )
            .limit(1);

          if (awayStatsResult.length > 0) {
            const stats = awayStatsResult[0];
            await db
              .update(teamStats)
              .set({
                wins: stats.wins + (awayWon ? 1 : 0),
                losses: stats.losses + (homeWon ? 1 : 0),
                ties: stats.ties + (tie ? 1 : 0),
                pointsFor: stats.pointsFor + worker.awayScore,
                pointsAgainst: stats.pointsAgainst + worker.homeScore,
                updatedAt: new Date().toISOString(),
              })
              .where(
                and(eq(teamStats.teamId, game.awayTeamId), eq(teamStats.seasonId, targetSeasonId))
              );
          }
        } else {
          // No worker found - complete with current scores
          await db
            .update(games)
            .set({
              status: 'completed',
              quarter: 4,
              timeRemaining: '00:00',
              updatedAt: new Date().toISOString(),
            })
            .where(eq(games.id, game.id));
        }
      }

      const nextWeek = currentWeek + 1;

      // Update season week
      await db
        .update(seasons)
        .set({
          currentWeek: nextWeek,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(seasons.id, targetSeasonId));

      res.json({
        success: true,
        data: {
          previousWeek: currentWeek,
          currentWeek: nextWeek,
          seasonId: targetSeasonId,
          completedGames: inProgressGames.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Reset season (development only)
   * @route POST /api/schedule/reset-season
   */
  static resetSeason = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { seasonId } = req.body;

      let targetSeasonId = seasonId;

      if (!targetSeasonId) {
        const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

        if (currentSeason.length > 0) {
          targetSeasonId = currentSeason[0].id;
        }
      }

      if (!targetSeasonId) {
        throw NotFoundError('No season found');
      }

      // Get season
      const seasonResult = await db
        .select()
        .from(seasons)
        .where(eq(seasons.id, targetSeasonId))
        .limit(1);

      if (seasonResult.length === 0) {
        throw NotFoundError('Season not found');
      }

      // Get all game IDs for this season first
      const seasonGames = await db
        .select({ id: games.id })
        .from(games)
        .where(eq(games.seasonId, targetSeasonId));

      const gameIds = seasonGames.map((g) => g.id);

      // Delete in correct order to avoid FOREIGN KEY constraint errors
      // 1. Delete plays that reference games
      if (gameIds.length > 0) {
        for (const gameId of gameIds) {
          await db.delete(plays).where(eq(plays.gameId, gameId));
        }
      }

      // 2. Delete teamGameStats that reference games
      if (gameIds.length > 0) {
        for (const gameId of gameIds) {
          await db.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));
        }
      }

      // 3. Delete all games for this season
      await db.delete(games).where(eq(games.seasonId, targetSeasonId));

      // 4. Delete team stats for this season
      await db.delete(teamStats).where(eq(teamStats.seasonId, targetSeasonId));

      // 5. Delete player stats for this season
      await db.delete(playerStats).where(eq(playerStats.seasonId, targetSeasonId));

      // Recreate team stats with zeros for this season
      const allTeams = await db.select().from(teams);
      const freshTeamStats = allTeams.map((team) => ({
        teamId: team.id,
        seasonId: targetSeasonId,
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

      await db.insert(teamStats).values(freshTeamStats).onConflictDoNothing();

      // Regenerate schedule automatically
      const season = seasonResult[0];
      const scheduleResult = await ScheduleController.generateScheduleLogic(
        db,
        targetSeasonId,
        season.startDate || new Date(season.year, 8, 8).toISOString() // Default: Sep 8
      );

      // Update season status to regular season week 1
      await db
        .update(seasons)
        .set({
          status: 'regular',
          currentWeek: 1,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(seasons.id, targetSeasonId));

      res.json({
        success: true,
        data: {
          seasonId: targetSeasonId,
          message: 'Season reset successfully. Schedule regenerated with fresh stats.',
          gamesGenerated: scheduleResult.gamesGenerated,
          teamsScheduled: scheduleResult.teamsScheduled,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Simulate all background games for a specific week (excluding user's game)
   * @route POST /api/schedule/week/:week/simulate-background
   */
  static simulateWeekBackgroundGames = async (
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

      const { week } = req.params;
      const { excludeGameId } = req.body;
      const weekNumber = parseInt(week, 10);

      console.log(
        `[BackgroundSim] simulateWeekBackgroundGames called for week ${weekNumber}, excludeGameId: ${excludeGameId || 'none'}`
      );

      if (isNaN(weekNumber)) {
        throw BadRequestError('Invalid week number');
      }

      // Get current season
      const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

      if (currentSeason.length === 0) {
        throw NotFoundError('No season found');
      }

      const seasonId = currentSeason[0].id;

      // Get all games for this week
      const weekGamesQuery = db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, weekNumber)));

      const allWeekGames = await weekGamesQuery;
      console.log(
        `[BackgroundSim] Found ${allWeekGames.length} total games for week ${weekNumber}`
      );

      // Only simulate scheduled games (not in_progress or completed)
      const weekGames = allWeekGames.filter((g) => g.status === 'scheduled');
      console.log(
        `[BackgroundSim] Found ${weekGames.length} scheduled games for week ${weekNumber}`
      );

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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get live status of all games for a specific week
   * @route GET /api/schedule/week/:week/live-status
   */
  static getWeekGamesLiveStatus = async (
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

      const { week } = req.params;
      const weekNumber = parseInt(week, 10);

      if (isNaN(weekNumber)) {
        throw BadRequestError('Invalid week number');
      }

      // Get current season
      const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

      if (currentSeason.length === 0) {
        throw NotFoundError('No season found');
      }

      const seasonId = currentSeason[0].id;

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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Start gradual background simulation for all games in a week
   * @route POST /api/schedule/week/:week/start-background-simulation
   */
  static startBackgroundSimulation = async (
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

      const { week } = req.params;
      const { excludeGameId, simulationSpeed = 'normal' } = req.body;
      const weekNumber = parseInt(week, 10);

      if (isNaN(weekNumber)) {
        throw BadRequestError('Invalid week number');
      }

      // Get current season
      const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

      if (currentSeason.length === 0) {
        throw NotFoundError('No season found');
      }

      const seasonId = currentSeason[0].id;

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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Stop background simulation for a week
   * @route POST /api/schedule/week/:week/stop-background-simulation
   */
  static stopBackgroundSimulation = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { week } = req.params;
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Accelerate background simulation for a week to finish quickly
   * @route POST /api/schedule/week/:week/accelerate-background-simulation
   */
  static accelerateBackgroundSimulation = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { week } = req.params;
      const weekNumber = parseInt(week, 10);

      if (isNaN(weekNumber)) {
        throw BadRequestError('Invalid week number');
      }

      const { simulationSpeed = 'fast' } = req.body;

      backgroundGameSimulation.accelerateWeekSimulation(
        weekNumber,
        simulationSpeed as SimulationSpeed
      );

      res.json({
        success: true,
        data: {
          message: `Background simulation accelerated for week ${weekNumber}`,
          week: weekNumber,
          speed: simulationSpeed,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Pause background simulation for a week (keeps state, stops intervals)
   * @route POST /api/schedule/week/:week/pause-background-simulation
   */
  static pauseBackgroundSimulation = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { week } = req.params;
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Resume background simulation for a week
   * @route POST /api/schedule/week/:week/resume-background-simulation
   */
  static resumeBackgroundSimulation = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { week } = req.params;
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
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get enhanced live status with background simulation data
   * @route GET /api/schedule/week/:week/live-status-enhanced
   */
  static getWeekGamesLiveStatusEnhanced = async (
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

      const { week } = req.params;
      const weekNumber = parseInt(week, 10);

      if (isNaN(weekNumber)) {
        throw BadRequestError('Invalid week number');
      }

      // Get simulation status from background service
      const simulationStatus = await backgroundGameSimulation.getSimulationStatus(weekNumber);

      // Get current season
      const currentSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);

      if (currentSeason.length === 0) {
        throw NotFoundError('No season found');
      }

      const seasonId = currentSeason[0].id;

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
        const simStatus = simulationStatus.find((s) => s.gameId === game.id);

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
          };
        }

        return game;
      });

      res.json({
        success: true,
        data: enhancedGames,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Reset a game to its initial state (scheduled)
   * This allows the user to restart a game from the beginning
   * @route POST /api/schedule/game/:gameId/reset
   */
  static resetGame = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { gameId } = req.params;

      // Reset game to scheduled state
      await db
        .update(games)
        .set({
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
          quarter: 0,
          timeRemaining: '15:00',
          possession: undefined,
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
    } catch (error) {
      next(error);
    }
  };
}

// Helper function to get round name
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

export default ScheduleController;
