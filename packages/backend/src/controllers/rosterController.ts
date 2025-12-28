import { Request, Response, NextFunction } from 'express';
import { eq, and, sql, ne } from 'drizzle-orm';
import { getDatabase, initDatabase } from '../db/connection';
import { teams, players, playerStatuses } from '../db/schema';
import { NotFoundError, BadRequestError } from '../middleware/errorHandler';

// NFL Salary Cap constants (2024 season)
const SALARY_CAP = {
  TEAM_CAP: 255400000, // $255.4 million
  MINIMUM_SPEND: 214650000, // 89% of cap floor
  ROOKIE_MINIMUM: 795000,
  VETERAN_MINIMUM: 1125000,
};

const ROSTER_LIMITS = {
  ACTIVE_ROSTER: 53,
  PRACTICE_SQUAD: 16,
  INJURED_RESERVE: 999,
};

/**
 * Roster Controller
 * Handles roster management endpoints including player status updates,
 * lineup management, and player transactions with salary cap validation
 */
export class RosterController {
  /**
   * Get team roster with salary cap information
   * @route GET /api/rosters/:teamId
   */
  static getTeamRoster = async (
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

      // Verify team exists
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
        })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Get all players for this team
      const roster = await db
        .select()
        .from(players)
        .where(eq(players.teamId, teamId))
        .orderBy(players.position, players.lastName);

      // Calculate salary cap usage
      const totalSalary = roster.reduce((sum, player) => sum + player.salary, 0);
      const capSpace = SALARY_CAP.TEAM_CAP - totalSalary;

      // Group players by status
      const activePlayers = roster.filter(p => p.status === 'active');
      const inactivePlayers = roster.filter(p => p.status === 'inactive');
      const injuredReserve = roster.filter(p => p.status === 'injured_reserve');
      const practiceSquad = roster.filter(p => p.status === 'practice_squad');

      res.json({
        success: true,
        data: {
          team: team[0],
          roster: {
            all: roster,
            active: activePlayers,
            inactive: inactivePlayers,
            injuredReserve,
            practiceSquad,
          },
          rosterCounts: {
            total: roster.length,
            active: activePlayers.length,
            inactive: inactivePlayers.length,
            injuredReserve: injuredReserve.length,
            practiceSquad: practiceSquad.length,
            maxActive: ROSTER_LIMITS.ACTIVE_ROSTER,
            maxPracticeSquad: ROSTER_LIMITS.PRACTICE_SQUAD,
          },
          salaryCap: {
            teamCap: SALARY_CAP.TEAM_CAP,
            totalSalary,
            capSpace,
            capUsagePercent: ((totalSalary / SALARY_CAP.TEAM_CAP) * 100).toFixed(2),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update player status (active, inactive, IR, practice squad)
   * @route PUT /api/rosters/:teamId/players/:playerId/status
   */
  static updatePlayerStatus = async (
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

      const { teamId, playerId } = req.params;
      const { status } = req.body;

      // Validate status
      if (!status || !playerStatuses.includes(status)) {
        throw BadRequestError(
          `Invalid status. Must be one of: ${playerStatuses.join(', ')}`
        );
      }

      // Verify team exists
      const team = await db
        .select({ id: teams.id })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Verify player exists and belongs to team
      const player = await db
        .select()
        .from(players)
        .where(and(eq(players.id, playerId), eq(players.teamId, teamId)))
        .limit(1);

      if (player.length === 0) {
        throw NotFoundError(
          `Player with ID '${playerId}' not found on team '${teamId}'`
        );
      }

      // Check roster limits before activating
      if (status === 'active') {
        const activeCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(players)
          .where(
            and(
              eq(players.teamId, teamId),
              eq(players.status, 'active'),
              ne(players.id, playerId)
            )
          );

        if (activeCount[0].count >= ROSTER_LIMITS.ACTIVE_ROSTER) {
          throw BadRequestError(
            `Cannot activate player. Active roster limit (${ROSTER_LIMITS.ACTIVE_ROSTER}) reached.`
          );
        }
      }

      // Check practice squad limits
      if (status === 'practice_squad') {
        const psCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(players)
          .where(
            and(
              eq(players.teamId, teamId),
              eq(players.status, 'practice_squad'),
              ne(players.id, playerId)
            )
          );

        if (psCount[0].count >= ROSTER_LIMITS.PRACTICE_SQUAD) {
          throw BadRequestError(
            `Cannot add to practice squad. Practice squad limit (${ROSTER_LIMITS.PRACTICE_SQUAD}) reached.`
          );
        }
      }

      // Update player status
      await db
        .update(players)
        .set({
          status,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(players.id, playerId));

      // Get updated player
      const updatedPlayer = await db
        .select()
        .from(players)
        .where(eq(players.id, playerId))
        .limit(1);

      res.json({
        success: true,
        data: {
          message: `Player status updated to '${status}'`,
          player: updatedPlayer[0],
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get team lineup (starters by position)
   * @route GET /api/rosters/:teamId/lineup
   */
  static getTeamLineup = async (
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

      // Verify team exists
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
        })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Get all active players
      const activePlayers = await db
        .select()
        .from(players)
        .where(
          and(
            eq(players.teamId, teamId),
            eq(players.status, 'active')
          )
        )
        .orderBy(players.position, players.depthChartPosition);

      // Get starters (players marked as starter)
      const starters = activePlayers.filter(p => p.isStarter);
      const backups = activePlayers.filter(p => !p.isStarter);

      // Group by position
      const startersByPosition: Record<string, typeof activePlayers> = {};
      const backupsByPosition: Record<string, typeof activePlayers> = {};

      starters.forEach(player => {
        if (!startersByPosition[player.position]) {
          startersByPosition[player.position] = [];
        }
        startersByPosition[player.position].push(player);
      });

      backups.forEach(player => {
        if (!backupsByPosition[player.position]) {
          backupsByPosition[player.position] = [];
        }
        backupsByPosition[player.position].push(player);
      });

      res.json({
        success: true,
        data: {
          team: team[0],
          lineup: {
            starters,
            backups,
            startersByPosition,
            backupsByPosition,
          },
          counts: {
            totalActive: activePlayers.length,
            starters: starters.length,
            backups: backups.length,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update lineup (set starters and depth chart)
   * @route PUT /api/rosters/:teamId/lineup
   */
  static updateTeamLineup = async (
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
      const { starterIds, depthChart } = req.body;

      // Validate input
      if (!starterIds && !depthChart) {
        throw BadRequestError(
          'Must provide either starterIds (array of player IDs) or depthChart (object mapping playerId to position number)'
        );
      }

      // Verify team exists
      const team = await db
        .select({ id: teams.id })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Update starters if provided
      if (starterIds && Array.isArray(starterIds)) {
        // First, reset all players to non-starter
        await db
          .update(players)
          .set({
            isStarter: false,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(players.teamId, teamId));

        // Set specified players as starters
        for (const playerId of starterIds) {
          await db
            .update(players)
            .set({
              isStarter: true,
              updatedAt: new Date().toISOString(),
            })
            .where(and(eq(players.id, playerId), eq(players.teamId, teamId)));
        }
      }

      // Update depth chart if provided
      if (depthChart && typeof depthChart === 'object') {
        for (const [playerId, position] of Object.entries(depthChart)) {
          if (typeof position === 'number') {
            await db
              .update(players)
              .set({
                depthChartPosition: position,
                updatedAt: new Date().toISOString(),
              })
              .where(and(eq(players.id, playerId), eq(players.teamId, teamId)));
          }
        }
      }

      // Get updated lineup
      const updatedPlayers = await db
        .select()
        .from(players)
        .where(eq(players.teamId, teamId))
        .orderBy(players.position, players.depthChartPosition);

      res.json({
        success: true,
        data: {
          message: 'Lineup updated successfully',
          players: updatedPlayers,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Sign a free agent player
   * @route POST /api/rosters/:teamId/transactions/sign
   */
  static signPlayer = async (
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
      const { playerId, salary, contractYears } = req.body;

      // Validate input
      if (!playerId) {
        throw BadRequestError('playerId is required');
      }
      if (!salary || salary <= 0) {
        throw BadRequestError('Valid salary is required');
      }
      if (!contractYears || contractYears <= 0) {
        throw BadRequestError('Valid contractYears is required');
      }

      // Verify team exists
      const team = await db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Verify player exists and is a free agent
      const player = await db
        .select()
        .from(players)
        .where(eq(players.id, playerId))
        .limit(1);

      if (player.length === 0) {
        throw NotFoundError(`Player with ID '${playerId}' not found`);
      }

      if (player[0].teamId !== null && player[0].status !== 'free_agent') {
        throw BadRequestError(
          `Player '${player[0].firstName} ${player[0].lastName}' is not a free agent`
        );
      }

      // Calculate current team salary
      const teamPlayers = await db
        .select({ salary: players.salary })
        .from(players)
        .where(eq(players.teamId, teamId));

      const currentSalary = teamPlayers.reduce((sum, p) => sum + p.salary, 0);
      const newTotalSalary = currentSalary + salary;

      // Check salary cap
      if (newTotalSalary > SALARY_CAP.TEAM_CAP) {
        const overage = newTotalSalary - SALARY_CAP.TEAM_CAP;
        throw BadRequestError(
          `Signing this player would exceed salary cap by $${overage.toLocaleString()}. ` +
          `Current cap space: $${(SALARY_CAP.TEAM_CAP - currentSalary).toLocaleString()}`
        );
      }

      // Check active roster limit
      const activeCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(players)
        .where(and(eq(players.teamId, teamId), eq(players.status, 'active')));

      if (activeCount[0].count >= ROSTER_LIMITS.ACTIVE_ROSTER) {
        throw BadRequestError(
          `Cannot sign player. Active roster limit (${ROSTER_LIMITS.ACTIVE_ROSTER}) reached.`
        );
      }

      // Sign the player
      await db
        .update(players)
        .set({
          teamId,
          salary,
          contractYears,
          status: 'active',
          updatedAt: new Date().toISOString(),
        })
        .where(eq(players.id, playerId));

      // Get updated player
      const signedPlayer = await db
        .select()
        .from(players)
        .where(eq(players.id, playerId))
        .limit(1);

      res.status(201).json({
        success: true,
        data: {
          message: `Successfully signed ${signedPlayer[0].firstName} ${signedPlayer[0].lastName} to ${team[0].name}`,
          player: signedPlayer[0],
          contract: {
            salary,
            years: contractYears,
            totalValue: salary * contractYears,
          },
          salaryCap: {
            previousCapSpace: SALARY_CAP.TEAM_CAP - currentSalary,
            newCapSpace: SALARY_CAP.TEAM_CAP - newTotalSalary,
            capUsed: newTotalSalary,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Release a player (make them a free agent)
   * @route POST /api/rosters/:teamId/transactions/release
   */
  static releasePlayer = async (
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
      const { playerId } = req.body;

      if (!playerId) {
        throw BadRequestError('playerId is required');
      }

      // Verify team exists
      const team = await db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Verify player exists and is on this team
      const player = await db
        .select()
        .from(players)
        .where(and(eq(players.id, playerId), eq(players.teamId, teamId)))
        .limit(1);

      if (player.length === 0) {
        throw NotFoundError(
          `Player with ID '${playerId}' not found on team '${teamId}'`
        );
      }

      const releasedSalary = player[0].salary;

      // Release the player
      await db
        .update(players)
        .set({
          teamId: null,
          status: 'free_agent',
          isStarter: false,
          depthChartPosition: 1,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(players.id, playerId));

      // Calculate new cap space
      const remainingPlayers = await db
        .select({ salary: players.salary })
        .from(players)
        .where(eq(players.teamId, teamId));

      const newTotalSalary = remainingPlayers.reduce((sum, p) => sum + p.salary, 0);

      res.json({
        success: true,
        data: {
          message: `Released ${player[0].firstName} ${player[0].lastName} from ${team[0].name}`,
          player: {
            id: player[0].id,
            name: `${player[0].firstName} ${player[0].lastName}`,
            position: player[0].position,
          },
          salaryCap: {
            salaryFreed: releasedSalary,
            newCapSpace: SALARY_CAP.TEAM_CAP - newTotalSalary,
            capUsed: newTotalSalary,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Trade players between teams
   * @route POST /api/rosters/:teamId/transactions/trade
   */
  static tradePlayer = async (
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
      const { targetTeamId, outgoingPlayerIds, incomingPlayerIds } = req.body;

      // Validate input
      if (!targetTeamId) {
        throw BadRequestError('targetTeamId is required');
      }
      if (!outgoingPlayerIds || !Array.isArray(outgoingPlayerIds) || outgoingPlayerIds.length === 0) {
        throw BadRequestError('outgoingPlayerIds must be a non-empty array');
      }
      if (!incomingPlayerIds || !Array.isArray(incomingPlayerIds) || incomingPlayerIds.length === 0) {
        throw BadRequestError('incomingPlayerIds must be a non-empty array');
      }

      // Verify both teams exist
      const sourceTeam = await db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (sourceTeam.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      const targetTeam = await db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(eq(teams.id, targetTeamId))
        .limit(1);

      if (targetTeam.length === 0) {
        throw NotFoundError(`Target team with ID '${targetTeamId}' not found`);
      }

      // Verify outgoing players belong to source team
      const outgoingPlayers = await db
        .select()
        .from(players)
        .where(eq(players.teamId, teamId));

      const validOutgoing = outgoingPlayers.filter(p =>
        outgoingPlayerIds.includes(p.id)
      );

      if (validOutgoing.length !== outgoingPlayerIds.length) {
        throw BadRequestError('Some outgoing players not found on source team');
      }

      // Verify incoming players belong to target team
      const incomingPlayers = await db
        .select()
        .from(players)
        .where(eq(players.teamId, targetTeamId));

      const validIncoming = incomingPlayers.filter(p =>
        incomingPlayerIds.includes(p.id)
      );

      if (validIncoming.length !== incomingPlayerIds.length) {
        throw BadRequestError('Some incoming players not found on target team');
      }

      // Calculate salary impact
      const outgoingSalary = validOutgoing.reduce((sum, p) => sum + p.salary, 0);
      const incomingSalary = validIncoming.reduce((sum, p) => sum + p.salary, 0);

      // Get current team salaries
      const sourceTeamPlayers = await db
        .select({ salary: players.salary })
        .from(players)
        .where(eq(players.teamId, teamId));

      const targetTeamPlayers = await db
        .select({ salary: players.salary })
        .from(players)
        .where(eq(players.teamId, targetTeamId));

      const sourceCurrentSalary = sourceTeamPlayers.reduce((sum, p) => sum + p.salary, 0);
      const targetCurrentSalary = targetTeamPlayers.reduce((sum, p) => sum + p.salary, 0);

      const sourceNewSalary = sourceCurrentSalary - outgoingSalary + incomingSalary;
      const targetNewSalary = targetCurrentSalary - incomingSalary + outgoingSalary;

      // Check salary caps
      if (sourceNewSalary > SALARY_CAP.TEAM_CAP) {
        throw BadRequestError(
          `Trade would put ${sourceTeam[0].name} over salary cap by $${(sourceNewSalary - SALARY_CAP.TEAM_CAP).toLocaleString()}`
        );
      }

      if (targetNewSalary > SALARY_CAP.TEAM_CAP) {
        throw BadRequestError(
          `Trade would put ${targetTeam[0].name} over salary cap by $${(targetNewSalary - SALARY_CAP.TEAM_CAP).toLocaleString()}`
        );
      }

      // Execute trade - move outgoing players to target team
      for (const playerId of outgoingPlayerIds) {
        await db
          .update(players)
          .set({
            teamId: targetTeamId,
            isStarter: false,
            depthChartPosition: 1,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(players.id, playerId));
      }

      // Move incoming players to source team
      for (const playerId of incomingPlayerIds) {
        await db
          .update(players)
          .set({
            teamId,
            isStarter: false,
            depthChartPosition: 1,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(players.id, playerId));
      }

      res.json({
        success: true,
        data: {
          message: 'Trade completed successfully',
          trade: {
            sourceTeam: {
              id: sourceTeam[0].id,
              name: sourceTeam[0].name,
              playersTraded: validOutgoing.map(p => ({
                id: p.id,
                name: `${p.firstName} ${p.lastName}`,
                position: p.position,
                salary: p.salary,
              })),
              playersReceived: validIncoming.map(p => ({
                id: p.id,
                name: `${p.firstName} ${p.lastName}`,
                position: p.position,
                salary: p.salary,
              })),
              salaryCap: {
                previousCapUsed: sourceCurrentSalary,
                newCapUsed: sourceNewSalary,
                capSpace: SALARY_CAP.TEAM_CAP - sourceNewSalary,
              },
            },
            targetTeam: {
              id: targetTeam[0].id,
              name: targetTeam[0].name,
              playersTraded: validIncoming.map(p => ({
                id: p.id,
                name: `${p.firstName} ${p.lastName}`,
                position: p.position,
                salary: p.salary,
              })),
              playersReceived: validOutgoing.map(p => ({
                id: p.id,
                name: `${p.firstName} ${p.lastName}`,
                position: p.position,
                salary: p.salary,
              })),
              salaryCap: {
                previousCapUsed: targetCurrentSalary,
                newCapUsed: targetNewSalary,
                capSpace: SALARY_CAP.TEAM_CAP - targetNewSalary,
              },
            },
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get free agents
   * @route GET /api/rosters/free-agents
   */
  static getFreeAgents = async (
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

      const { position } = req.query;

      // Get all free agents (players with no team or free_agent status)
      let query = db
        .select()
        .from(players)
        .where(
          sql`${players.teamId} IS NULL OR ${players.status} = 'free_agent'`
        );

      const freeAgents = await query.orderBy(players.overallRating);

      // Filter by position if specified
      let filteredAgents = freeAgents;
      if (position && typeof position === 'string') {
        filteredAgents = freeAgents.filter(p =>
          p.position.toLowerCase() === position.toLowerCase()
        );
      }

      // Group by position
      const byPosition: Record<string, typeof freeAgents> = {};
      filteredAgents.forEach(player => {
        if (!byPosition[player.position]) {
          byPosition[player.position] = [];
        }
        byPosition[player.position].push(player);
      });

      res.json({
        success: true,
        data: {
          freeAgents: filteredAgents,
          byPosition,
          count: filteredAgents.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get salary cap information for a team
   * @route GET /api/rosters/:teamId/salary-cap
   */
  static getSalaryCap = async (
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

      // Verify team exists
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
        })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Get all players and their salaries
      const teamPlayers = await db
        .select({
          id: players.id,
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
          salary: players.salary,
          contractYears: players.contractYears,
          status: players.status,
        })
        .from(players)
        .where(eq(players.teamId, teamId))
        .orderBy(sql`${players.salary} DESC`);

      const totalSalary = teamPlayers.reduce((sum, p) => sum + p.salary, 0);
      const capSpace = SALARY_CAP.TEAM_CAP - totalSalary;

      // Top 5 highest paid players
      const topSalaries = teamPlayers.slice(0, 5);

      // Salary by position group
      const salaryByPosition: Record<string, number> = {};
      teamPlayers.forEach(p => {
        if (!salaryByPosition[p.position]) {
          salaryByPosition[p.position] = 0;
        }
        salaryByPosition[p.position] += p.salary;
      });

      res.json({
        success: true,
        data: {
          team: team[0],
          salaryCap: {
            teamCap: SALARY_CAP.TEAM_CAP,
            minimumSpend: SALARY_CAP.MINIMUM_SPEND,
            totalCommitted: totalSalary,
            capSpace,
            capUsagePercent: Number(((totalSalary / SALARY_CAP.TEAM_CAP) * 100).toFixed(2)),
            isOverCap: totalSalary > SALARY_CAP.TEAM_CAP,
            isUnderFloor: totalSalary < SALARY_CAP.MINIMUM_SPEND,
          },
          playerContracts: teamPlayers,
          topSalaries,
          salaryByPosition,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default RosterController;
