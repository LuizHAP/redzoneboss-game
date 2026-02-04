import type { TeamStats } from '@/db/schema/seasons';
import type { ITeamStatsRepository } from '@/repositories/stats/ITeamStatsRepository';

export class TeamStatsService {
  constructor(private readonly teamStatsRepository: ITeamStatsRepository) {}

  /**
   * Get league rankings (all teams sorted by record)
   * @param seasonId - Season ID
   * @param statType - Type of stat to sort by (default: win percentage)
   * @returns Array of teams ranked by specified stat
   */
  async getLeagueRankings(seasonId: string, statType?: string): Promise<TeamStats[]> {
    const allStats = await this.teamStatsRepository.findBySeason(seasonId);
    return this.calculateStatRankings(allStats, statType);
  }

  /**
   * Calculate stat rankings by sorting teams by specified stat
   * @param teamStats - Array of team stats
   * @param statType - Type of stat to sort by
   * @returns Ranked array of team stats
   */
  calculateStatRankings(teamStats: TeamStats[], statType?: string): TeamStats[] {
    return [...teamStats].sort((a, b) => {
      const aWinPct = this.calculateWinPercentage(a.wins, a.losses, a.ties);
      const bWinPct = this.calculateWinPercentage(b.wins, b.losses, b.ties);

      if (statType === 'pointsFor') {
        return b.pointsFor - a.pointsFor;
      }
      if (statType === 'pointsAgainst') {
        return a.pointsAgainst - b.pointsAgainst;
      }
      if (statType === 'pointDifferential') {
        const aDiff = a.pointsFor - a.pointsAgainst;
        const bDiff = b.pointsFor - b.pointsAgainst;
        return bDiff - aDiff;
      }

      // Default: sort by win percentage
      if (bWinPct !== aWinPct) return bWinPct - aWinPct;

      // Tiebreaker: point differential
      const aDiff = a.pointsFor - a.pointsAgainst;
      const bDiff = b.pointsFor - b.pointsAgainst;
      return bDiff - aDiff;
    });
  }

  /**
   * Calculate win percentage
   * @param wins - Number of wins
   * @param losses - Number of losses
   * @param ties - Number of ties
   * @returns Win percentage (0-100)
   */
  private calculateWinPercentage(wins: number, losses: number, ties: number): number {
    const totalGames = wins + losses + ties;
    if (totalGames === 0) return 0;
    return (wins / totalGames) * 100;
  }
}
