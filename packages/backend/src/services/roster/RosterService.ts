import { sql, ne } from 'drizzle-orm';

import type { IPlayerRepository } from '@/repositories/player/IPlayerRepository';
import type { ITeamRepository } from '@/repositories/team/ITeamRepository';
import { type Player, type Team } from '@endzone/shared';
import { ApiError } from '@/middleware/errorHandler';

// Type for player status
type PlayerStatus = 'active' | 'inactive' | 'injured_reserve' | 'practice_squad' | 'free_agent' | 'suspended';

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

export interface RosterOptions {
  teamId: string;
  includeSalary?: boolean;
  includeCounts?: boolean;
}

export interface LineupUpdate {
  starterIds?: string[];
  depthChart?: Record<string, number>;
}

export interface SalaryCapInfo {
  teamCap: number;
  minimumSpend: number;
  totalCommitted: number;
  capSpace: number;
  capUsagePercent: number;
  isOverCap: boolean;
  isUnderFloor: boolean;
}

export interface RosterCounts {
  total: number;
  active: number;
  inactive: number;
  injuredReserve: number;
  practiceSquad: number;
  maxActive: number;
  maxPracticeSquad: number;
}

export class RosterValidationError extends ApiError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'RosterValidationError';
  }
}

/**
 * RosterService - Manages team rosters, salary cap, and player transactions
 *
 * Business logic for:
 * - Roster retrieval and grouping by status
 * - Salary cap calculations and validations
 * - Player status updates with roster limits
 * - Lineup management (starters, depth chart)
 * - Free agent queries
 */
export class RosterService {
  constructor(
    private readonly playerRepo: IPlayerRepository,
    private readonly teamRepo: ITeamRepository
  ) {}

  /**
   * Get team roster with optional salary cap information
   */
  async getTeamRoster(options: RosterOptions): Promise<{
    team: Team;
    roster: {
      all: Player[];
      active: Player[];
      inactive: Player[];
      injuredReserve: Player[];
      practiceSquad: Player[];
    };
    rosterCounts?: RosterCounts;
    salaryCap?: {
      teamCap: number;
      totalSalary: number;
      capSpace: number;
      capUsagePercent: string;
    };
  }> {
    const { teamId, includeSalary = true, includeCounts = true } = options;

    // Get team
    const teamFromDb = await this.teamRepo.findById(teamId);
    if (!teamFromDb) {
      throw new RosterValidationError(`Team with ID '${teamId}' not found`);
    }

    // Handle logoUrl null -> empty string conversion for Team type
    const team: Team = {
      ...teamFromDb,
      logoUrl: teamFromDb.logoUrl || '',
    };

    // Get all players for this team
    const roster = await this.playerRepo.findByTeamId(teamId);

    // Calculate salary cap if requested
    let salaryCap;
    if (includeSalary) {
      const totalSalary = roster.reduce((sum, player) => sum + (player.salary || 0), 0);
      const capSpace = SALARY_CAP.TEAM_CAP - totalSalary;

      salaryCap = {
        teamCap: SALARY_CAP.TEAM_CAP,
        totalSalary,
        capSpace,
        capUsagePercent: ((totalSalary / SALARY_CAP.TEAM_CAP) * 100).toFixed(2),
      };
    }

    // Calculate roster counts if requested
    let rosterCounts;
    if (includeCounts) {
      const activePlayers = roster.filter((p) => p.status === 'active');
      const inactivePlayers = roster.filter((p) => p.status === 'inactive');
      const injuredReserve = roster.filter((p) => p.status === 'injured_reserve');
      const practiceSquad = roster.filter((p) => p.status === 'practice_squad');

      rosterCounts = {
        total: roster.length,
        active: activePlayers.length,
        inactive: inactivePlayers.length,
        injuredReserve: injuredReserve.length,
        practiceSquad: practiceSquad.length,
        maxActive: ROSTER_LIMITS.ACTIVE_ROSTER,
        maxPracticeSquad: ROSTER_LIMITS.PRACTICE_SQUAD,
      };
    }

    // Group players by status
    const activePlayers = roster.filter((p) => p.status === 'active');
    const inactivePlayers = roster.filter((p) => p.status === 'inactive');
    const injuredReserve = roster.filter((p) => p.status === 'injured_reserve');
    const practiceSquad = roster.filter((p) => p.status === 'practice_squad');

    return {
      team,
      roster: {
        all: roster,
        active: activePlayers,
        inactive: inactivePlayers,
        injuredReserve,
        practiceSquad,
      },
      rosterCounts,
      salaryCap,
    };
  }

  /**
   * Get team lineup with starters and backups grouped by position
   */
  async getTeamLineup(teamId: string): Promise<{
    team: Team;
    lineup: {
      starters: Player[];
      backups: Player[];
      startersByPosition: Record<string, Player[]>;
      backupsByPosition: Record<string, Player[]>;
    };
    counts: {
      totalActive: number;
      starters: number;
      backups: number;
    };
  }> {
    // Get team
    const teamFromDb = await this.teamRepo.findById(teamId);
    if (!teamFromDb) {
      throw new RosterValidationError(`Team with ID '${teamId}' not found`);
    }

    // Handle logoUrl null -> empty string conversion for Team type
    const team: Team = {
      ...teamFromDb,
      logoUrl: teamFromDb.logoUrl || '',
    };

    // Get all active players
    const activePlayers = await this.playerRepo.findByTeamIdAndStatus(teamId, 'active');

    // Get starters (players marked as starter)
    const starters = activePlayers.filter((p) => p.isStarter);
    const backups = activePlayers.filter((p) => !p.isStarter);

    // Group by position
    const startersByPosition: Record<string, Player[]> = {};
    const backupsByPosition: Record<string, Player[]> = {};

    starters.forEach((player) => {
      const pos = player.position;
      if (!startersByPosition[pos]) {
        startersByPosition[pos] = [];
      }
      startersByPosition[pos].push(player);
    });

    backups.forEach((player) => {
      const pos = player.position;
      if (!backupsByPosition[pos]) {
        backupsByPosition[pos] = [];
      }
      backupsByPosition[pos].push(player);
    });

    return {
      team,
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
    };
  }

  /**
   * Update player status with roster limit validation
   */
  async updatePlayerStatus(
    playerId: string,
    teamId: string,
    status: string
  ): Promise<{ message: string; player: Player }> {
    const validStatuses: PlayerStatus[] = ['active', 'inactive', 'injured_reserve', 'practice_squad'];

    // Validate status
    if (!validStatuses.includes(status as PlayerStatus)) {
      throw new RosterValidationError(
        `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      );
    }

    // Verify team exists
    const team = await this.teamRepo.findById(teamId);
    if (!team) {
      throw new RosterValidationError(`Team with ID '${teamId}' not found`);
    }

    // Verify player exists and belongs to team
    const player = await this.playerRepo.findById(playerId);
    if (!player || player.teamId !== teamId) {
      throw new RosterValidationError(`Player with ID '${playerId}' not found on team '${teamId}'`);
    }

    // Check roster limits before activating
    if (status === 'active') {
      const activeCount = await this.playerRepo.countByTeamIdAndStatusExcluding(
        teamId,
        'active',
        playerId
      );

      if (activeCount >= ROSTER_LIMITS.ACTIVE_ROSTER) {
        throw new RosterValidationError(
          `Cannot activate player. Active roster limit (${ROSTER_LIMITS.ACTIVE_ROSTER}) reached.`
        );
      }
    }

    // Check practice squad limits
    if (status === 'practice_squad') {
      const psCount = await this.playerRepo.countByTeamIdAndStatusExcluding(
        teamId,
        'practice_squad',
        playerId
      );

      if (psCount >= ROSTER_LIMITS.PRACTICE_SQUAD) {
        throw new RosterValidationError(
          `Cannot add to practice squad. Practice squad limit (${ROSTER_LIMITS.PRACTICE_SQUAD}) reached.`
        );
      }
    }

    // Update player status
    const updatedPlayer = await this.playerRepo.update(playerId, {
      status,
      updatedAt: new Date().toISOString(),
    });

    return {
      message: `Player status updated to '${status}'`,
      player: updatedPlayer,
    };
  }

  /**
   * Update lineup (set starters and depth chart)
   */
  async updateLineup(
    teamId: string,
    update: LineupUpdate
  ): Promise<{ message: string; players: Player[] }> {
    const { starterIds, depthChart } = update;

    if (!starterIds && !depthChart) {
      throw new RosterValidationError(
        'Must provide either starterIds (array of player IDs) or depthChart (object mapping playerId to position number)'
      );
    }

    // Verify team exists
    const team = await this.teamRepo.findById(teamId);
    if (!team) {
      throw new RosterValidationError(`Team with ID '${teamId}' not found`);
    }

    // Update starters if provided
    if (starterIds && Array.isArray(starterIds)) {
      // First, reset all players to non-starter
      await this.playerRepo.updateByTeamId(teamId, {
        isStarter: false,
        updatedAt: new Date().toISOString(),
      });

      // Set specified players as starters
      for (const playerId of starterIds) {
        await this.playerRepo.update(playerId, {
          isStarter: true,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    // Update depth chart if provided
    if (depthChart && typeof depthChart === 'object') {
      for (const [playerId, position] of Object.entries(depthChart)) {
        if (typeof position === 'number') {
          await this.playerRepo.update(playerId, {
            depthChartPosition: position,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }

    // Get updated lineup
    const updatedPlayers = await this.playerRepo.findByTeamId(teamId);

    return {
      message: 'Lineup updated successfully',
      players: updatedPlayers,
    };
  }

  /**
   * Get salary cap information for a team
   */
  async getSalaryCap(teamId: string): Promise<{
    team: Team;
    salaryCap: SalaryCapInfo;
    playerContracts: Array<{
      id: string;
      firstName: string;
      lastName: string;
      position: string;
      salary: number;
      contractYears: number | null;
      status: string;
    }>;
    topSalaries: Array<{
      id: string;
      firstName: string;
      lastName: string;
      position: string;
      salary: number;
    }>;
    salaryByPosition: Record<string, number>;
  }> {
    // Verify team exists
    const teamFromDb = await this.teamRepo.findById(teamId);
    if (!teamFromDb) {
      throw new RosterValidationError(`Team with ID '${teamId}' not found`);
    }

    // Handle logoUrl null -> empty string conversion for Team type
    const team: Team = {
      ...teamFromDb,
      logoUrl: teamFromDb.logoUrl || '',
    };

    // Get all players and their salaries
    const teamPlayers = await this.playerRepo.findByTeamIdOrderBySalary(teamId);

    const totalSalary = teamPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const capSpace = SALARY_CAP.TEAM_CAP - totalSalary;

    // Top 5 highest paid players
    const topSalaries = teamPlayers.slice(0, 5).map((p) => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      position: p.position,
      salary: p.salary || 0,
    }));

    // Salary by position group
    const salaryByPosition: Record<string, number> = {};
    teamPlayers.forEach((p) => {
      const pos = p.position;
      if (!salaryByPosition[pos]) {
        salaryByPosition[pos] = 0;
      }
      salaryByPosition[pos] += p.salary || 0;
    });

    const playerContracts = teamPlayers.map((p) => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      position: p.position,
      salary: p.salary || 0,
      contractYears: p.contractYears,
      status: p.status,
    }));

    return {
      team,
      salaryCap: {
        teamCap: SALARY_CAP.TEAM_CAP,
        minimumSpend: SALARY_CAP.MINIMUM_SPEND,
        totalCommitted: totalSalary,
        capSpace,
        capUsagePercent: Number(((totalSalary / SALARY_CAP.TEAM_CAP) * 100).toFixed(2)),
        isOverCap: totalSalary > SALARY_CAP.TEAM_CAP,
        isUnderFloor: totalSalary < SALARY_CAP.MINIMUM_SPEND,
      },
      playerContracts,
      topSalaries,
      salaryByPosition,
    };
  }

  /**
   * Get free agents (players with no team or free_agent status)
   */
  async getFreeAgents(position?: string): Promise<{
    freeAgents: Player[];
    byPosition: Record<string, Player[]>;
    count: number;
  }> {
    const freeAgents = await this.playerRepo.findFreeAgents(position);

    // Group by position
    const byPosition: Record<string, Player[]> = {};
    freeAgents.forEach((player) => {
      const pos = player.position;
      if (!byPosition[pos]) {
        byPosition[pos] = [];
      }
      byPosition[pos].push(player);
    });

    return {
      freeAgents,
      byPosition,
      count: freeAgents.length,
    };
  }
}
