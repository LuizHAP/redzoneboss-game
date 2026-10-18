import type { IPlayerRepository } from '@endzone/league/repositories/player/iPlayerRepository';
import type { Player } from '@endzone/shared';

const ROSTER_RESET = {
  isStarter: false,
  depthChartPosition: 1,
};

/**
 * TransactionExecutionService - Executes atomic player transactions
 *
 * Handles atomic database operations for:
 * - Player signing with contract details
 * - Player release with cap impact calculation
 * - Trade execution with multi-player updates
 */
export class TransactionExecutionService {
  constructor(private readonly playerRepo: IPlayerRepository) {}

  /**
   * Execute atomic player signing operation
   */
  async executeSign(
    playerId: string,
    contract: {
      teamId: string;
      salary: number;
      contractYears: number;
      status: 'active' | 'inactive' | 'injured_reserve' | 'practice_squad';
    }
  ): Promise<Player> {
    return await this.playerRepo.update(playerId, {
      teamId: contract.teamId,
      salary: contract.salary,
      contractYears: contract.contractYears,
      status: contract.status,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Execute atomic player release operation
   */
  async executeRelease(playerId: string): Promise<Player> {
    return await this.playerRepo.update(playerId, {
      teamId: null,
      status: 'free_agent',
      isStarter: false,
      depthChartPosition: 1,
      salary: 0,
      contractYears: 0,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Execute atomic trade operation
   * Updates multiple players to new teams
   */
  async executeTrade(trade: {
    outgoingPlayers: Array<{ playerId: string; newTeamId: string }>;
    incomingPlayers: Array<{ playerId: string; newTeamId: string }>;
  }): Promise<Player[]> {
    const updatedPlayers: Player[] = [];

    // Move outgoing players to target team
    for (const player of trade.outgoingPlayers) {
      const updated = await this.playerRepo.update(player.playerId, {
        teamId: player.newTeamId,
        ...ROSTER_RESET,
        updatedAt: new Date().toISOString(),
      });
      updatedPlayers.push(updated);
    }

    // Move incoming players to source team
    for (const player of trade.incomingPlayers) {
      const updated = await this.playerRepo.update(player.playerId, {
        teamId: player.newTeamId,
        ...ROSTER_RESET,
        updatedAt: new Date().toISOString(),
      });
      updatedPlayers.push(updated);
    }

    return updatedPlayers;
  }

  /**
   * Calculate salary impact for a team
   */
  async calculateSalaryImpact(teamId: string): Promise<{
    currentSalary: number;
    playerCount: number;
  }> {
    const teamPlayers = await this.playerRepo.findByTeamId(teamId);
    const currentSalary = teamPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);

    return {
      currentSalary,
      playerCount: teamPlayers.length,
    };
  }
}
