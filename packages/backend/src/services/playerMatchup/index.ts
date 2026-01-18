import type {
  MatchupPlayer,
  MatchupResult,
  MatchupAnalysis,
  MatchupType,
} from './types';

/**
 * Service for calculating and analyzing player-vs-player matchups
 */
export class PlayerMatchupService {
  /**
   * Calculate matchup between offensive and defensive players
   */
  public calculateMatchup(
    offensivePlayer: MatchupPlayer,
    defensivePlayer: MatchupPlayer
  ): MatchupResult {
    const ovrDifference = offensivePlayer.overallRating - defensivePlayer.overallRating;

    const advantage =
      Math.abs(ovrDifference) < 5
        ? 'even'
        : ovrDifference > 0
        ? 'offense'
        : 'defense';

    const advantagePercentage = this.calculateAdvantagePercentage(ovrDifference);
    const predictedWinProbability = this.calculateWinProbability(ovrDifference);

    return {
      offensivePlayer,
      defensivePlayer,
      advantage,
      advantagePercentage,
      predictedWinProbability,
      ovrDifference,
    };
  }

  /**
   * Analyze matchup with detailed insights
   */
  public analyzeMatchup(
    offensivePlayer: MatchupPlayer,
    defensivePlayer: MatchupPlayer
  ): MatchupAnalysis {
    const matchup = this.calculateMatchup(offensivePlayer, defensivePlayer);
    const keyFactors = this.identifyKeyFactors(matchup);
    const recommendation = this.generateRecommendation(matchup);

    return {
      matchup,
      keyFactors,
      recommendation,
    };
  }

  /**
   * Calculate multiple matchups in batch
   */
  public calculateBatchMatchups(
    matchups: Array<{
      offense: MatchupPlayer;
      defense: MatchupPlayer;
    }>
  ): MatchupResult[] {
    return matchups.map((m) => this.calculateMatchup(m.offense, m.defense));
  }

  /**
   * Find best matchup for offensive player
   */
  public findBestDefensiveTarget(
    offensivePlayer: MatchupPlayer,
    defensivePlayers: MatchupPlayer[]
  ): MatchupResult | null {
    if (defensivePlayers.length === 0) return null;

    const matchups = defensivePlayers.map((defender) =>
      this.calculateMatchup(offensivePlayer, defender)
    );

    return matchups.reduce((best, current) =>
      current.predictedWinProbability > best.predictedWinProbability
        ? current
        : best
    );
  }

  /**
   * Find worst matchup for offensive player
   */
  public findWorstDefensiveMatchup(
    offensivePlayer: MatchupPlayer,
    defensivePlayers: MatchupPlayer[]
  ): MatchupResult | null {
    if (defensivePlayers.length === 0) return null;

    const matchups = defensivePlayers.map((defender) =>
      this.calculateMatchup(offensivePlayer, defender)
    );

    return matchups.reduce((worst, current) =>
      current.predictedWinProbability < worst.predictedWinProbability
        ? current
        : worst
    );
  }

  /**
   * Calculate advantage percentage from OVR difference
   */
  private calculateAdvantagePercentage(ovrDifference: number): number {
    const normalized = Math.abs(ovrDifference) / 99;
    const percentage = normalized * 100;

    return Math.min(100, Math.round(percentage * 10) / 10);
  }

  /**
   * Calculate win probability based on OVR difference
   */
  private calculateWinProbability(ovrDifference: number): number {
    const baseProb = 0.5;
    const ovrImpact = ovrDifference / 200;

    const probability = baseProb + ovrImpact;

    return Math.max(0, Math.min(1, probability));
  }

  /**
   * Identify key factors in the matchup
   */
  private identifyKeyFactors(matchup: MatchupResult): string[] {
    const factors: string[] = [];

    if (Math.abs(matchup.ovrDifference) >= 15) {
      factors.push('Significant OVR mismatch');
    }

    if (matchup.predictedWinProbability >= 0.7) {
      factors.push('Strong offensive advantage');
    } else if (matchup.predictedWinProbability <= 0.3) {
      factors.push('Strong defensive advantage');
    }

    if (matchup.advantage === 'even') {
      factors.push('Evenly matched players');
    }

    return factors;
  }

  /**
   * Generate tactical recommendation based on matchup
   */
  private generateRecommendation(matchup: MatchupResult): string {
    if (matchup.advantage === 'offense') {
      if (matchup.advantagePercentage >= 15) {
        return 'Exploit this favorable matchup aggressively';
      }
      return 'Target this matchup when possible';
    } else if (matchup.advantage === 'defense') {
      if (matchup.advantagePercentage >= 15) {
        return 'Avoid this unfavorable matchup';
      }
      return 'Use caution when engaging this defender';
    }

    return 'Neutral matchup, execute your game plan';
  }

  /**
   * Determine matchup type based on positions
   */
  public determineMatchupType(
    offensivePosition: string,
    defensivePosition: string
  ): MatchupType | null {
    const matchupMap: Record<string, MatchupType> = {
      'QB-DE': 'QB_vs_DL',
      'QB-DT': 'QB_vs_DL',
      'QB-NT': 'QB_vs_DL',
      'QB-OLB': 'QB_vs_LB',
      'QB-ILB': 'QB_vs_LB',
      'QB-MLB': 'QB_vs_LB',
      'QB-CB': 'QB_vs_DB',
      'QB-FS': 'QB_vs_DB',
      'QB-SS': 'QB_vs_DB',
      'RB-DE': 'RB_vs_DL',
      'RB-DT': 'RB_vs_DL',
      'RB-NT': 'RB_vs_DL',
      'RB-OLB': 'RB_vs_LB',
      'RB-ILB': 'RB_vs_LB',
      'RB-MLB': 'RB_vs_LB',
      'WR-CB': 'WR_vs_DB',
      'WR-FS': 'WR_vs_DB',
      'WR-SS': 'WR_vs_DB',
      'TE-OLB': 'TE_vs_LB',
      'TE-ILB': 'TE_vs_LB',
      'TE-MLB': 'TE_vs_LB',
      'TE-CB': 'TE_vs_DB',
      'TE-FS': 'TE_vs_DB',
      'TE-SS': 'TE_vs_DB',
    };

    const key = `${offensivePosition}-${defensivePosition}`;
    return matchupMap[key] ?? null;
  }
}

/**
 * Factory function for creating player matchup service
 */
export function createPlayerMatchupService(): PlayerMatchupService {
  return new PlayerMatchupService();
}

/**
 * Default singleton instance
 */
export const playerMatchupService = new PlayerMatchupService();
