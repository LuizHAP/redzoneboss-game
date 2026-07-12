import type { IPlayerRepository } from '@/repositories/player/iPlayerRepository';

// Type for player status
type PlayerStatus =
  | 'active'
  | 'inactive'
  | 'injured_reserve'
  | 'practice_squad'
  | 'free_agent'
  | 'suspended';

const ROSTER_LIMITS = {
  ACTIVE_ROSTER: 53,
  PRACTICE_SQUAD: 16,
  INJURED_RESERVE: 999,
};

export interface RosterValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * RosterValidationService - Handles roster limit and eligibility validation
 *
 * Business logic for:
 * - Validating active roster (53) and practice squad (16) limits
 * - Checking player eligibility for status changes
 */
export class RosterValidationService {
  constructor(private readonly playerRepository: IPlayerRepository) {}

  /**
   * Validate roster limits for active roster and practice squad
   */
  async validateRosterLimits(teamId: string): Promise<RosterValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    const players = await this.playerRepository.findByTeamId(teamId);
    const activeCount = players.filter((p) => p.status === 'active').length;
    const psCount = players.filter((p) => p.status === 'practice_squad').length;

    if (activeCount > ROSTER_LIMITS.ACTIVE_ROSTER) {
      errors.push(`Active roster exceeds limit: ${activeCount}/${ROSTER_LIMITS.ACTIVE_ROSTER}`);
    }

    if (psCount > ROSTER_LIMITS.PRACTICE_SQUAD) {
      errors.push(`Practice squad exceeds limit: ${psCount}/${ROSTER_LIMITS.PRACTICE_SQUAD}`);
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

    if (newStatus === 'active') {
      const activeCount = await this.playerRepository.countByTeamIdAndStatusExcluding(
        teamId,
        'active',
        playerId
      );
      if (activeCount >= ROSTER_LIMITS.ACTIVE_ROSTER) {
        errors.push(`Active roster limit (${ROSTER_LIMITS.ACTIVE_ROSTER}) reached.`);
      }
    }

    if (newStatus === 'practice_squad') {
      const psCount = await this.playerRepository.countByTeamIdAndStatusExcluding(
        teamId,
        'practice_squad',
        playerId
      );
      if (psCount >= ROSTER_LIMITS.PRACTICE_SQUAD) {
        errors.push(`Practice squad limit (${ROSTER_LIMITS.PRACTICE_SQUAD}) reached.`);
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }
}
