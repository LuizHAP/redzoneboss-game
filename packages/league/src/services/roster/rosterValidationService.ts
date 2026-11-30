import type { ILeagueRulesRepository } from '../../repositories/leagueRules/iLeagueRulesRepository';
import type { IPlayerRepository } from '../../repositories/player/iPlayerRepository';
import type { InjuryGate } from '../injury/injuryGate';

// Type for player status
type PlayerStatus =
  | 'active'
  | 'inactive'
  | 'injured_reserve'
  | 'practice_squad'
  | 'free_agent'
  | 'suspended';

export interface RosterValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * RosterValidationService - Handles roster limit and eligibility validation
 *
 * Business logic for:
 * - Validating active roster and practice squad limits (from the league rules)
 * - Checking player eligibility for status changes
 */
export class RosterValidationService {
  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly leagueRulesRepository: ILeagueRulesRepository,
    private readonly injuryGate?: InjuryGate
  ) {}

  /**
   * Validate roster limits for active roster and practice squad
   */
  async validateRosterLimits(teamId: string): Promise<RosterValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    const rules = await this.leagueRulesRepository.getRules();
    const players = await this.playerRepository.findByTeamId(teamId);
    const activeCount = players.filter((p) => p.status === 'active').length;
    const psCount = players.filter((p) => p.status === 'practice_squad').length;

    if (activeCount > rules.activeRosterLimit) {
      errors.push(`Active roster exceeds limit: ${activeCount}/${rules.activeRosterLimit}`);
    }

    if (psCount > rules.practiceSquadLimit) {
      errors.push(`Practice squad exceeds limit: ${psCount}/${rules.practiceSquadLimit}`);
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Validate player eligibility for status change
   */
  async validateRosterEligibility(
    playerId: string,
    teamId: string,
    newStatus: PlayerStatus
  ): Promise<RosterValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    const validStatuses: PlayerStatus[] = [
      'active',
      'inactive',
      'injured_reserve',
      'practice_squad',
      'free_agent',
      'suspended',
    ];

    if (!validStatuses.includes(newStatus)) {
      errors.push(`Invalid status: ${newStatus}`);
      return { isValid: false, errors, warnings };
    }

    const player = await this.playerRepository.findById(playerId);
    if (!player || player.teamId !== teamId) {
      errors.push(`Player '${playerId}' not found on team '${teamId}'`);
      return { isValid: false, errors, warnings };
    }

    const blocked = await this.injuryGate?.blockedBy(playerId, player.status, newStatus);
    if (blocked != null) errors.push(blocked);

    const rules = await this.leagueRulesRepository.getRules();

    if (newStatus === 'active') {
      const activeCount = await this.playerRepository.countByTeamIdAndStatusExcluding(
        teamId,
        'active',
        playerId
      );
      if (activeCount >= rules.activeRosterLimit) {
        errors.push(`Active roster limit (${rules.activeRosterLimit}) reached.`);
      }
    }

    if (newStatus === 'practice_squad') {
      const psCount = await this.playerRepository.countByTeamIdAndStatusExcluding(
        teamId,
        'practice_squad',
        playerId
      );
      if (psCount >= rules.practiceSquadLimit) {
        errors.push(`Practice squad limit (${rules.practiceSquadLimit}) reached.`);
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }
}
