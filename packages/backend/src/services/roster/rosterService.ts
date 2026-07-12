import {
  emptyRoster,
  emptyCounts,
  groupPlayersByStatus,
  calculateRosterCounts,
  calculateSalaryInfo,
  formatTeam,
  mapPlayerContracts,
  mapTopSalaries,
  groupByPosition,
} from './helpers';
import { RosterValidationService } from './rosterValidationService';
import { SalaryCapService } from './salaryCapService';
import type { RosterOptions, LineupUpdate, TeamRosterResult } from './types';

import { ApiError } from '@/middleware/errorHandler';
import type { IPlayerRepository } from '@/repositories/player/iPlayerRepository';
import type { ITeamRepository } from '@/repositories/team/iTeamRepository';

const SALARY_CAP = { TEAM_CAP: 255400000 };

export class RosterValidationError extends ApiError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'RosterValidationError';
  }
}

export { type RosterOptions, type LineupUpdate } from './types';

/**
 * RosterService - Orchestrates roster operations using sub-services
 *
 * Delegates to:
 * - SalaryCapService for salary calculations
 * - RosterValidationService for roster validation
 */
export class RosterService {
  constructor(
    private readonly playerRepo: IPlayerRepository,
    private readonly teamRepo: ITeamRepository,
    private readonly salaryCapService: SalaryCapService,
    private readonly rosterValidationService: RosterValidationService
  ) {}

  async getTeamRoster(options: RosterOptions): Promise<TeamRosterResult> {
    const { teamId, includeSalary = true, includeCounts = true } = options;
    const team = formatTeam(await this.teamRepo.findById(teamId));
    const roster = await this.playerRepo.findByTeamId(teamId);

    if (!roster?.length) {
      const result: TeamRosterResult = { team, roster: emptyRoster, rosterCounts: emptyCounts };
      if (includeSalary) {
        result.salaryCap = {
          teamCap: SALARY_CAP.TEAM_CAP,
          totalSalary: 0,
          capSpace: SALARY_CAP.TEAM_CAP,
          capUsagePercent: '0.00',
        };
      }
      return result;
    }

    const result: TeamRosterResult = { team, roster: groupPlayersByStatus(roster) };
    if (includeCounts) result.rosterCounts = calculateRosterCounts(roster);
    if (includeSalary) {
      result.salaryCap = { teamCap: SALARY_CAP.TEAM_CAP, ...calculateSalaryInfo(roster) };
    }
    return result;
  }

  async getTeamLineup(teamId: string) {
    const team = formatTeam(await this.teamRepo.findById(teamId));
    const activePlayers = await this.playerRepo.findByTeamIdAndStatus(teamId, 'active');
    const starters = activePlayers.filter((p) => p.isStarter);
    const backups = activePlayers.filter((p) => !p.isStarter);

    return {
      team,
      lineup: {
        starters,
        backups,
        startersByPosition: groupByPosition(starters),
        backupsByPosition: groupByPosition(backups),
      },
      counts: {
        totalActive: activePlayers.length,
        starters: starters.length,
        backups: backups.length,
      },
    };
  }

  async updatePlayerStatus(playerId: string, teamId: string, status: string) {
    const validation = await this.rosterValidationService.validateRosterEligibility(
      playerId,
      teamId,
      status as 'active' | 'inactive' | 'injured_reserve' | 'practice_squad'
    );

    if (!validation.isValid) {
      throw new RosterValidationError(validation.errors.join('; '));
    }

    const updatedPlayer = await this.playerRepo.update(playerId, {
      status: status as
        | 'active'
        | 'inactive'
        | 'injured_reserve'
        | 'practice_squad'
        | 'free_agent'
        | 'suspended',
      updatedAt: new Date().toISOString(),
    });
    return { message: `Player status updated to '${status}'`, player: updatedPlayer };
  }

  async updateLineup(teamId: string, update: LineupUpdate) {
    const { starterIds, depthChart } = update;

    if (!starterIds && !depthChart) {
      throw new RosterValidationError('Must provide starterIds or depthChart');
    }

    formatTeam(await this.teamRepo.findById(teamId));

    if (starterIds?.length) {
      await this.playerRepo.updateByTeamId(teamId, {
        isStarter: false,
        updatedAt: new Date().toISOString(),
      });
      for (const playerId of starterIds) {
        await this.playerRepo.update(playerId, {
          isStarter: true,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    if (depthChart) {
      for (const [playerId, position] of Object.entries(depthChart)) {
        if (typeof position === 'number') {
          await this.playerRepo.update(playerId, {
            depthChartPosition: position,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }

    const updatedPlayers = await this.playerRepo.findByTeamId(teamId);
    return { message: 'Lineup updated successfully', players: updatedPlayers };
  }

  async getSalaryCap(teamId: string) {
    const team = formatTeam(await this.teamRepo.findById(teamId));
    const salaryCapInfo = await this.salaryCapService.getSalaryCapInfo(teamId);
    const teamPlayers = await this.playerRepo.findByTeamIdOrderBySalary(teamId);

    const salaryByPosition: Record<string, number> = {};
    teamPlayers.forEach((p) => {
      salaryByPosition[p.position] = (salaryByPosition[p.position] ?? 0) + (p.salary ?? 0);
    });

    return {
      team,
      salaryCap: salaryCapInfo,
      playerContracts: mapPlayerContracts(teamPlayers),
      topSalaries: mapTopSalaries(teamPlayers),
      salaryByPosition,
    };
  }

  async getFreeAgents(position?: string) {
    const freeAgents = await this.playerRepo.findFreeAgents(position);
    return { freeAgents, byPosition: groupByPosition(freeAgents), count: freeAgents.length };
  }
}
