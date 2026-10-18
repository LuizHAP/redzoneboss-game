import type { ILeagueRulesRepository } from '@endzone/league/repositories/leagueRules/iLeagueRulesRepository';
import type { IPlayerRepository } from '@endzone/league/repositories/player/iPlayerRepository';
import type { ITeamRepository } from '@endzone/league/repositories/team/iTeamRepository';
import { type Player } from '@endzone/shared';

import { RosterTransactionError } from './rosterTransactionService';

const SALARY_TOLERANCE = 0.1;

export interface TradeValidationRequest {
  targetTeamId: string;
  outgoingPlayerIds: string[];
  incomingPlayerIds: string[];
}

export interface TradeValidationResult {
  valid: boolean;
  sourceTeam: { id: string; name: string };
  targetTeam: { id: string; name: string };
  outgoingPlayers: Player[];
  incomingPlayers: Player[];
  errors: string[];
}

/**
 * TradeValidationService - Validates trade proposals
 *
 * Business rules:
 * - Salaries must be within 10% of each other
 * - Teams must have roster space for incoming players
 * - Players cannot be traded to same team
 * - Validate all players involved in trade exist
 */
export class TradeValidationService {
  constructor(
    private readonly playerRepo: IPlayerRepository,
    private readonly teamRepo: ITeamRepository,
    private readonly leagueRulesRepository: ILeagueRulesRepository
  ) {}

  async validateTrade(
    sourceTeamId: string,
    request: TradeValidationRequest
  ): Promise<TradeValidationResult> {
    const { targetTeamId, outgoingPlayerIds, incomingPlayerIds } = request;
    const errors: string[] = [];

    const sourceTeam = await this.teamRepo.findById(sourceTeamId);
    if (!sourceTeam) throw new RosterTransactionError(`Team with ID '${sourceTeamId}' not found`);

    const targetTeam = await this.teamRepo.findById(targetTeamId);
    if (!targetTeam)
      throw new RosterTransactionError(`Target team with ID '${targetTeamId}' not found`);

    if (sourceTeamId === targetTeamId) {
      throw new RosterTransactionError('Cannot trade players with your own team');
    }

    const outgoingPlayers = await this.verifyPlayers(
      outgoingPlayerIds,
      sourceTeamId,
      errors,
      'source'
    );
    const incomingPlayers = await this.verifyPlayers(
      incomingPlayerIds,
      targetTeamId,
      errors,
      'target'
    );

    if (errors.length > 0) {
      return this.buildResult(
        false,
        sourceTeam,
        targetTeam,
        outgoingPlayers,
        incomingPlayers,
        errors
      );
    }

    const salaryError = this.validateSalaryMatching(outgoingPlayers, incomingPlayers);
    if (salaryError) errors.push(salaryError);

    const rosterError = await this.validateRosterSpace(
      sourceTeamId,
      targetTeamId,
      incomingPlayerIds.length,
      outgoingPlayerIds.length
    );
    if (rosterError) errors.push(rosterError);

    return this.buildResult(
      errors.length === 0,
      sourceTeam,
      targetTeam,
      outgoingPlayers,
      incomingPlayers,
      errors
    );
  }

  private async verifyPlayers(
    playerIds: string[],
    expectedTeamId: string,
    errors: string[],
    teamLabel: 'source' | 'target'
  ): Promise<Player[]> {
    const players: Player[] = [];
    for (const playerId of playerIds) {
      const player = await this.playerRepo.findById(playerId);
      if (!player) {
        errors.push(`Player with ID '${playerId}' not found`);
      } else if (player.teamId !== expectedTeamId) {
        errors.push(`Player '${player.firstName} ${player.lastName}' is not on ${teamLabel} team`);
      } else {
        players.push(player);
      }
    }
    return players;
  }

  private validateSalaryMatching(
    outgoingPlayers: Player[],
    incomingPlayers: Player[]
  ): string | null {
    const outgoingSalary = outgoingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const incomingSalary = incomingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const salaryDifference = Math.abs(outgoingSalary - incomingSalary);
    const toleranceAmount = Math.max(outgoingSalary, incomingSalary) * SALARY_TOLERANCE;

    if (salaryDifference > toleranceAmount) {
      return `Trade salaries must match within 10%. Difference: $${salaryDifference.toLocaleString()}`;
    }
    return null;
  }

  private async validateRosterSpace(
    sourceTeamId: string,
    targetTeamId: string,
    incomingCount: number,
    outgoingCount: number
  ): Promise<string | null> {
    const { activeRosterLimit } = await this.leagueRulesRepository.getRules();
    const [sourceActive, targetActive] = await Promise.all([
      this.playerRepo.findByTeamIdAndStatus(sourceTeamId, 'active'),
      this.playerRepo.findByTeamIdAndStatus(targetTeamId, 'active'),
    ]);

    const sourceNewCount = sourceActive.length + incomingCount - outgoingCount;
    if (sourceNewCount > activeRosterLimit) {
      return `Source team would exceed active roster limit (${activeRosterLimit})`;
    }

    const targetNewCount = targetActive.length + outgoingCount - incomingCount;
    if (targetNewCount > activeRosterLimit) {
      return `Target team would exceed active roster limit (${activeRosterLimit})`;
    }

    return null;
  }

  private buildResult(
    valid: boolean,
    sourceTeam: { id: string; name: string },
    targetTeam: { id: string; name: string },
    outgoingPlayers: Player[],
    incomingPlayers: Player[],
    errors: string[]
  ): TradeValidationResult {
    return {
      valid,
      sourceTeam: { id: sourceTeam.id, name: sourceTeam.name },
      targetTeam: { id: targetTeam.id, name: targetTeam.name },
      outgoingPlayers,
      incomingPlayers,
      errors,
    };
  }
}
