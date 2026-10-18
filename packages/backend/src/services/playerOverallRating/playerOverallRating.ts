import {
  POSITION_WEIGHTS,
  DEFAULT_OVR_CONFIG,
} from '@endzone/league/services/playerOverallRating/config';
import type {
  Position,
  PlayerAttributes,
  OVRCalculationResult,
  OVRConfig,
  PositionWeights,
} from '@endzone/league/services/playerOverallRating/types';

/**
 * Calculates overall rating (OVR) for a player based on position-specific attributes
 */
export class PlayerOverallRatingService {
  private config: OVRConfig;

  constructor(config: OVRConfig = DEFAULT_OVR_CONFIG) {
    this.config = config;
  }

  /**
   * Calculate OVR for a player
   */
  public calculateOVR(position: Position, attributes: PlayerAttributes): number {
    const result = this.calculateOVRWithBreakdown(position, attributes);
    return result.overallRating;
  }

  /**
   * Calculate OVR with detailed breakdown of contributions
   */
  public calculateOVRWithBreakdown(
    position: Position,
    attributes: PlayerAttributes
  ): OVRCalculationResult {
    const weights = this.getPositionWeights(position);
    const breakdown: OVRCalculationResult['breakdown'] = [];
    let weightedSum = 0;

    for (const [attributeName, weight] of Object.entries(weights)) {
      const attributeValue = attributes[attributeName] ?? 50;
      const contribution = attributeValue * weight;

      weightedSum += contribution;

      breakdown.push({
        attributeName,
        value: attributeValue,
        weight,
        contribution,
      });
    }

    const rawOVR = weightedSum;
    const clampedOVR = this.clampRating(rawOVR);
    const finalOVR = this.config.roundToInteger ? Math.round(clampedOVR) : clampedOVR;

    return {
      overallRating: finalOVR,
      breakdown: breakdown.sort((a, b) => b.contribution - a.contribution).slice(0, 6),
    };
  }

  /**
   * Calculate OVR for multiple players in batch
   */
  public calculateBatchOVR(
    players: Array<{ position: Position; attributes: PlayerAttributes }>
  ): number[] {
    return players.map((player) => this.calculateOVR(player.position, player.attributes));
  }

  /**
   * Get the position-specific weights
   */
  private getPositionWeights(position: Position): PositionWeights {
    const weights = POSITION_WEIGHTS[position];

    if (!weights) {
      throw new Error(`No OVR weights defined for position: ${position}`);
    }

    return weights;
  }

  /**
   * Clamp rating within configured min/max bounds
   */
  private clampRating(rating: number): number {
    return Math.max(this.config.minRating, Math.min(this.config.maxRating, rating));
  }

  /**
   * Get attribute importance ranking for a position
   */
  public getAttributeImportance(position: Position): Array<{
    attribute: string;
    weight: number;
  }> {
    const weights = this.getPositionWeights(position);
    const total = Object.values(weights).reduce((a, b) => a + b, 0);

    return Object.entries(weights)
      .map(([attribute, weight]) => ({ attribute, weight: weight / total }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 6);
  }
}

/**
 * Factory function for creating OVR service instance
 */
export function createPlayerOverallRatingService(config?: OVRConfig): PlayerOverallRatingService {
  return new PlayerOverallRatingService(config);
}

/**
 * Default singleton instance
 */
export const playerOVRService = new PlayerOverallRatingService();
