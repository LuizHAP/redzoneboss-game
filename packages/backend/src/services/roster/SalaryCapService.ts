import type { IPlayerRepository } from '@/repositories/player/IPlayerRepository';

// NFL Salary Cap constants (2024 season)
const SALARY_CAP = {
  TEAM_CAP: 255400000, // $255.4 million
  MINIMUM_SPEND: 214650000, // 89% of cap floor
  ROOKIE_MINIMUM: 795000,
  VETERAN_MINIMUM: 1125000,
};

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
  constructor(private readonly playerRepository: IPlayerRepository) {}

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
    const players = await this.playerRepository.findByTeamId(teamId);

    if (!players || players.length === 0) {
      return {
        teamCap: SALARY_CAP.TEAM_CAP,
        minimumSpend: SALARY_CAP.MINIMUM_SPEND,
        totalCommitted: 0,
        capSpace: SALARY_CAP.TEAM_CAP,
        capUsagePercent: 0,
        isOverCap: false,
        isUnderFloor: true,
      };
    }

    // Add empty array guard (Decision #14)
    if (!players || !Array.isArray(players) || players.length === 0) {
      return {
        teamCap: SALARY_CAP.TEAM_CAP,
        minimumSpend: SALARY_CAP.MINIMUM_SPEND,
        totalCommitted: 0,
        capSpace: SALARY_CAP.TEAM_CAP,
        capUsagePercent: 0,
        isOverCap: false,
        isUnderFloor: true,
      };
    }

    const totalCommitted = players.reduce((sum, player) => sum + (player.salary ?? 0), 0);

    const capSpace = SALARY_CAP.TEAM_CAP - totalCommitted;
    const capUsagePercent = Number(((totalCommitted / SALARY_CAP.TEAM_CAP) * 100).toFixed(2));

    return {
      teamCap: SALARY_CAP.TEAM_CAP,
      minimumSpend: SALARY_CAP.MINIMUM_SPEND,
      totalCommitted,
      capSpace,
      capUsagePercent,
      isOverCap: totalCommitted > SALARY_CAP.TEAM_CAP,
      isUnderFloor: totalCommitted < SALARY_CAP.MINIMUM_SPEND,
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
    const players = await this.playerRepository.findByTeamId(teamId);

    const currentTotal = players?.length
      ? players.reduce((sum, player) => sum + (player.salary ?? 0), 0)
      : 0;

    const newTotal =
      operation === 'add' ? currentTotal + playerSalary : Math.max(0, currentTotal - playerSalary);

    const currentCapSpace = SALARY_CAP.TEAM_CAP - currentTotal;
    const newCapSpace = SALARY_CAP.TEAM_CAP - newTotal;
    const capSpaceChange = newCapSpace - currentCapSpace;

    return {
      currentTotal,
      newTotal,
      capSpaceChange,
      newCapSpace,
      isOverCap: newTotal > SALARY_CAP.TEAM_CAP,
      isUnderFloor: newTotal < SALARY_CAP.MINIMUM_SPEND,
    };
  }
}
