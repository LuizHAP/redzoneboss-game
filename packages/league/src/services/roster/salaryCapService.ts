import type { ILeagueRulesRepository } from '../../repositories/leagueRules/iLeagueRulesRepository';
import type { IPlayerRepository } from '../../repositories/player/iPlayerRepository';

export interface SalaryCapInfo {
  teamCap: number;
  minimumSpend: number;
  totalCommitted: number;
  capSpace: number;
  capUsagePercent: number;
  isOverCap: boolean;
  isUnderFloor: boolean;
}

export interface CapImpact {
  currentTotal: number;
  newTotal: number;
  capSpaceChange: number;
  newCapSpace: number;
  isOverCap: boolean;
  isUnderFloor: boolean;
}

/**
 * SalaryCapService - Handles salary cap calculations and validations
 *
 * Business logic for:
 * - Calculating total team salary by status
 * - Computing salary cap space and usage
 * - Projecting cap impact for player transactions
 */
export class SalaryCapService {
  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly leagueRulesRepository: ILeagueRulesRepository
  ) {}

  /**
   * Calculate total salary for a team by player status
   */
  async calculateTeamSalary(teamId: string, status?: string): Promise<number> {
    const players =
      status !== undefined
        ? await this.playerRepository.findByTeamIdAndStatus(teamId, status)
        : await this.playerRepository.findByTeamId(teamId);

    return players.reduce((sum, player) => sum + (player.salary ?? 0), 0);
  }

  /**
   * Get comprehensive salary cap information for a team
   */
  async getSalaryCapInfo(teamId: string): Promise<SalaryCapInfo> {
    const rules = await this.leagueRulesRepository.getRules();
    const players = await this.playerRepository.findByTeamId(teamId);

    if (!players || players.length === 0) {
      return {
        teamCap: rules.salaryCap,
        minimumSpend: rules.salaryFloor,
        totalCommitted: 0,
        capSpace: rules.salaryCap,
        capUsagePercent: 0,
        isOverCap: false,
        isUnderFloor: true,
      };
    }

    // Add empty array guard (Decision #14)
    if (!players || !Array.isArray(players) || players.length === 0) {
      return {
        teamCap: rules.salaryCap,
        minimumSpend: rules.salaryFloor,
        totalCommitted: 0,
        capSpace: rules.salaryCap,
        capUsagePercent: 0,
        isOverCap: false,
        isUnderFloor: true,
      };
    }

    const totalCommitted = players.reduce((sum, player) => sum + (player.salary ?? 0), 0);

    const capSpace = rules.salaryCap - totalCommitted;
    const capUsagePercent = Number(((totalCommitted / rules.salaryCap) * 100).toFixed(2));

    return {
      teamCap: rules.salaryCap,
      minimumSpend: rules.salaryFloor,
      totalCommitted,
      capSpace,
      capUsagePercent,
      isOverCap: totalCommitted > rules.salaryCap,
      isUnderFloor: totalCommitted < rules.salaryFloor,
    };
  }

  /**
   * Calculate salary cap impact for a transaction (signing/release)
   */
  async calculateCapImpact(
    teamId: string,
    playerSalary: number,
    operation: 'add' | 'remove'
  ): Promise<CapImpact> {
    const rules = await this.leagueRulesRepository.getRules();
    const players = await this.playerRepository.findByTeamId(teamId);

    const currentTotal = players?.length
      ? players.reduce((sum, player) => sum + (player.salary ?? 0), 0)
      : 0;

    const newTotal =
      operation === 'add' ? currentTotal + playerSalary : Math.max(0, currentTotal - playerSalary);

    const currentCapSpace = rules.salaryCap - currentTotal;
    const newCapSpace = rules.salaryCap - newTotal;
    const capSpaceChange = newCapSpace - currentCapSpace;

    return {
      currentTotal,
      newTotal,
      capSpaceChange,
      newCapSpace,
      isOverCap: newTotal > rules.salaryCap,
      isUnderFloor: newTotal < rules.salaryFloor,
    };
  }
}
