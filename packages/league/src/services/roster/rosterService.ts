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
import { ApiError } from '../../errors/apiError';
import type { ILeagueRulesRepository } from '../../repositories/leagueRules/iLeagueRulesRepository';
import type { IPlayerRepository } from '../../repositories/player/iPlayerRepository';
import type { ITeamRepository } from '../../repositories/team/iTeamRepository';
import type { InjuryGate } from '../injury/injuryGate';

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
    private readonly rosterValidationService: RosterValidationService,
    private readonly leagueRulesRepository: ILeagueRulesRepository,
    private readonly injuryGate?: InjuryGate,
    private readonly transact?: <T>(work: (service: RosterService) => Promise<T>) => Promise<T>
  ) {}

  async getTeamRoster(options: RosterOptions): Promise<TeamRosterResult> {
    const { teamId, includeSalary = true, includeCounts = true } = options;
    const team = formatTeam(await this.teamRepo.findById(teamId));
    const roster = await this.playerRepo.findByTeamId(teamId);
    const rules = await this.leagueRulesRepository.getRules();

    if (!roster?.length) {
      const result: TeamRosterResult = {
        team,
        roster: emptyRoster,
        rosterCounts: emptyCounts(rules),
      };
      if (includeSalary) {
        result.salaryCap = {
          teamCap: rules.salaryCap,
          totalSalary: 0,
          capSpace: rules.salaryCap,
          capUsagePercent: '0.00',
        };
      }
      return result;
    }

    const result: TeamRosterResult = { team, roster: groupPlayersByStatus(roster) };
    if (includeCounts) result.rosterCounts = calculateRosterCounts(roster, rules);
    if (includeSalary) {
      result.salaryCap = { teamCap: rules.salaryCap, ...calculateSalaryInfo(roster, rules) };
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

  async updatePlayerStatus(
    playerId: string,
    teamId: string,
    status: string
  ): ReturnType<RosterService['moveToStatus']> {
    // The status and the week the player went on injured reserve are written together
    if (status === 'injured_reserve' && this.transact !== undefined) {
      return this.transact((service) => service.moveToStatus(playerId, teamId, status));
    }
    return this.moveToStatus(playerId, teamId, status);
  }

  private async moveToStatus(playerId: string, teamId: string, status: string) {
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
    if (status === 'injured_reserve') await this.injuryGate?.placedOnReserve(playerId);
    return { message: `Player status updated to '${status}'`, player: updatedPlayer };
  }

  async updateLineup(teamId: string, update: LineupUpdate) {
    const { starterIds, depthChart } = update;

    if (!starterIds && !depthChart) {
      throw new RosterValidationError('Must provide starterIds or depthChart');
    }

    formatTeam(await this.teamRepo.findById(teamId));

    if (starterIds !== undefined && starterIds.length > 0) {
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
