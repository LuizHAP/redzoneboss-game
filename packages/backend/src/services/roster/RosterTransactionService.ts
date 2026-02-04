import type { IPlayerRepository } from '@/repositories/player/IPlayerRepository';
import type { ITeamRepository } from '@/repositories/team/ITeamRepository';
import { type Player, type Team } from '@endzone/shared';
import { ApiError } from '@/middleware/errorHandler';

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

export interface SignPlayerRequest {
  playerId: string;
  salary: number;
  contractYears: number;
}

export interface TradeRequest {
  targetTeamId: string;
  outgoingPlayerIds: string[];
  incomingPlayerIds: string[];
}

export class RosterTransactionError extends ApiError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'RosterTransactionError';
  }
}

/**
 * RosterTransactionService - Handles player transactions (sign, release, trade)
 *
 * Business logic for:
 * - Player signing with salary cap validation
 * - Player release with cap impact
 * - Player trades between teams with cap validation
 */
export class RosterTransactionService {
  constructor(
    private readonly playerRepo: IPlayerRepository,
    private readonly teamRepo: ITeamRepository
  ) {}

  /**
   * Sign a free agent player to a team
   */
  async signPlayer(
    teamId: string,
    request: SignPlayerRequest
  ): Promise<{
    player: Player;
    team: Team;
    contract: {
      salary: number;
      years: number;
      totalValue: number;
    };
    salaryCap: {
      previousCapSpace: number;
      newCapSpace: number;
      capUsed: number;
    };
  }> {
    const { playerId, salary, contractYears } = request;

    // Verify team exists
    const team = await this.teamRepo.findById(teamId);
    if (!team) {
      throw new RosterTransactionError(`Team with ID '${teamId}' not found`);
    }

    // Verify player exists
    const player = await this.playerRepo.findById(playerId);
    if (!player) {
      throw new RosterTransactionError(`Player with ID '${playerId}' not found`);
    }

    // Verify player is a free agent
    if (player.teamId !== null && player.status !== 'free_agent') {
      throw new RosterTransactionError(
        `Player '${player.firstName} ${player.lastName}' is not a free agent`
      );
    }

    // Calculate current team salary
    const teamPlayers = await this.playerRepo.findByTeamId(teamId);
    const currentSalary = teamPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const newTotalSalary = currentSalary + salary;

    // Check salary cap
    if (newTotalSalary > SALARY_CAP.TEAM_CAP) {
      const overage = newTotalSalary - SALARY_CAP.TEAM_CAP;
      throw new RosterTransactionError(
        `Signing this player would exceed salary cap by $${overage.toLocaleString()}. ` +
          `Current cap space: $${(SALARY_CAP.TEAM_CAP - currentSalary).toLocaleString()}`
      );
    }

    // Check active roster limit
    const activePlayers = await this.playerRepo.findByTeamIdAndStatus(teamId, 'active');
    if (activePlayers.length >= ROSTER_LIMITS.ACTIVE_ROSTER) {
      throw new RosterTransactionError(
        `Cannot sign player. Active roster limit (${ROSTER_LIMITS.ACTIVE_ROSTER}) reached.`
      );
    }

    // Sign the player
    const updatedPlayer = await this.playerRepo.update(playerId, {
      teamId,
      salary,
      contractYears,
      status: 'active',
      updatedAt: new Date().toISOString(),
    });

    return {
      player: updatedPlayer,
      team,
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
    };
  }

  /**
   * Release a player (make them a free agent)
   */
  async releasePlayer(
    teamId: string,
    playerId: string
  ): Promise<{
    player: {
      id: string;
      name: string;
      position: string;
    };
    salaryCap: {
      salaryFreed: number;
      newCapSpace: number;
      capUsed: number;
    };
  }> {
    // Verify team exists
    const team = await this.teamRepo.findById(teamId);
    if (!team) {
      throw new RosterTransactionError(`Team with ID '${teamId}' not found`);
    }

    // Verify player exists and is on this team
    const player = await this.playerRepo.findById(playerId);
    if (!player || player.teamId !== teamId) {
      throw new RosterTransactionError(
        `Player with ID '${playerId}' not found on team '${teamId}'`
      );
    }

    const releasedSalary = player.salary || 0;

    // Release the player
    await this.playerRepo.update(playerId, {
      teamId: null,
      status: 'free_agent',
      isStarter: false,
      depthChartPosition: 1,
      updatedAt: new Date().toISOString(),
    });

    // Calculate new cap space
    const remainingPlayers = await this.playerRepo.findByTeamId(teamId);
    const newTotalSalary = remainingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);

    return {
      player: {
        id: player.id,
        name: `${player.firstName} ${player.lastName}`,
        position: player.position,
      },
      salaryCap: {
        salaryFreed: releasedSalary,
        newCapSpace: SALARY_CAP.TEAM_CAP - newTotalSalary,
        capUsed: newTotalSalary,
      },
    };
  }

  /**
   * Trade players between teams
   */
  async tradePlayers(
    sourceTeamId: string,
    request: TradeRequest
  ): Promise<{
    sourceTeam: {
      id: string;
      name: string;
    };
    targetTeam: {
      id: string;
      name: string;
    };
    playersTraded: {
      outgoing: Array<{
        id: string;
        name: string;
        position: string;
        salary: number;
      }>;
      incoming: Array<{
        id: string;
        name: string;
        position: string;
        salary: number;
      }>;
    };
    salaryCap: {
      source: {
        previousCapUsed: number;
        newCapUsed: number;
        capSpace: number;
      };
      target: {
        previousCapUsed: number;
        newCapUsed: number;
        capSpace: number;
      };
    };
  }> {
    const { targetTeamId, outgoingPlayerIds, incomingPlayerIds } = request;

    // Verify both teams exist
    const sourceTeam = await this.teamRepo.findById(sourceTeamId);
    if (!sourceTeam) {
      throw new RosterTransactionError(`Team with ID '${sourceTeamId}' not found`);
    }

    const targetTeam = await this.teamRepo.findById(targetTeamId);
    if (!targetTeam) {
      throw new RosterTransactionError(`Target team with ID '${targetTeamId}' not found`);
    }

    // Verify outgoing players belong to source team
    const outgoingPlayers: Player[] = [];
    for (const playerId of outgoingPlayerIds) {
      const player = await this.playerRepo.findById(playerId);
      if (!player) {
        throw new RosterTransactionError(`Player with ID '${playerId}' not found`);
      }
      if (player.teamId !== sourceTeamId) {
        throw new RosterTransactionError(
          `Player '${player.firstName} ${player.lastName}' is not on source team`
        );
      }
      outgoingPlayers.push(player);
    }

    // Verify incoming players belong to target team
    const incomingPlayers: Player[] = [];
    for (const playerId of incomingPlayerIds) {
      const player = await this.playerRepo.findById(playerId);
      if (!player) {
        throw new RosterTransactionError(`Player with ID '${playerId}' not found`);
      }
      if (player.teamId !== targetTeamId) {
        throw new RosterTransactionError(
          `Player '${player.firstName} ${player.lastName}' is not on target team`
        );
      }
      incomingPlayers.push(player);
    }

    // Calculate salary impact
    const outgoingSalary = outgoingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const incomingSalary = incomingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);

    // Get current team salaries
    const sourceTeamPlayers = await this.playerRepo.findByTeamId(sourceTeamId);
    const targetTeamPlayers = await this.playerRepo.findByTeamId(targetTeamId);

    const sourceCurrentSalary = sourceTeamPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const targetCurrentSalary = targetTeamPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);

    const sourceNewSalary = sourceCurrentSalary - outgoingSalary + incomingSalary;
    const targetNewSalary = targetCurrentSalary - incomingSalary + outgoingSalary;

    // Check salary caps
    if (sourceNewSalary > SALARY_CAP.TEAM_CAP) {
      throw new RosterTransactionError(
        `Trade would put ${sourceTeam.name} over salary cap by $${(sourceNewSalary - SALARY_CAP.TEAM_CAP).toLocaleString()}`
      );
    }

    if (targetNewSalary > SALARY_CAP.TEAM_CAP) {
      throw new RosterTransactionError(
        `Trade would put ${targetTeam.name} over salary cap by $${(targetNewSalary - SALARY_CAP.TEAM_CAP).toLocaleString()}`
      );
    }

    // Execute trade - move outgoing players to target team
    for (const playerId of outgoingPlayerIds) {
      await this.playerRepo.update(playerId, {
        teamId: targetTeamId,
        isStarter: false,
        depthChartPosition: 1,
        updatedAt: new Date().toISOString(),
      });
    }

    // Move incoming players to source team
    for (const playerId of incomingPlayerIds) {
      await this.playerRepo.update(playerId, {
        teamId: sourceTeamId,
        isStarter: false,
        depthChartPosition: 1,
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      sourceTeam: {
        id: sourceTeam.id,
        name: sourceTeam.name,
      },
      targetTeam: {
        id: targetTeam.id,
        name: targetTeam.name,
      },
      playersTraded: {
        outgoing: outgoingPlayers.map((p) => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          position: p.position,
          salary: p.salary || 0,
        })),
        incoming: incomingPlayers.map((p) => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          position: p.position,
          salary: p.salary || 0,
        })),
      },
      salaryCap: {
        source: {
          previousCapUsed: sourceCurrentSalary,
          newCapUsed: sourceNewSalary,
          capSpace: SALARY_CAP.TEAM_CAP - sourceNewSalary,
        },
        target: {
          previousCapUsed: targetCurrentSalary,
          newCapUsed: targetNewSalary,
          capSpace: SALARY_CAP.TEAM_CAP - targetNewSalary,
        },
      },
    };
  }
}
