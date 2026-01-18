import type {
  DevelopmentPlayer,
  DevelopmentResult,
  DevelopmentStage,
  DevelopmentConfig,
  SeasonPerformance,
  DevelopmentCurve,
  AttributeChange,
} from './types';

/**
 * Default configuration for player development
 */
const DEFAULT_CONFIG: DevelopmentConfig = {
  minAttributeChange: -3,
  maxAttributeChange: 5,
  primeAgeStart: 26,
  primeAgeEnd: 30,
  declineAgeStart: 31,
  performanceImpactMultiplier: 0.3,
};

/**
 * Service for managing player development and progression
 */
export class PlayerDevelopmentService {
  private config: DevelopmentConfig;

  constructor(config: DevelopmentConfig = DEFAULT_CONFIG) {
    this.config = config;
  }

  /**
   * Process player development for a season
   */
  public processSeasonDevelopment(
    player: DevelopmentPlayer,
    performance?: SeasonPerformance
  ): DevelopmentResult {
    const stage = this.getDevelopmentStage(player.age, player.experience);
    const curve = this.getDevelopmentCurve(stage);

    const attributeChanges = this.calculateAttributeChanges(
      player,
      curve,
      performance
    );

    const newAttributes = { ...player.attributes };
    attributeChanges.forEach((change) => {
      newAttributes[change.attribute] = change.newValue;
    });

    const oldOVR = player.overallRating;
    const newOVR = this.calculateNewOVR(player.position, newAttributes);
    const ovrChange = newOVR - oldOVR;

    return {
      playerId: player.id,
      oldOVR,
      newOVR,
      change: ovrChange,
      attributeChanges,
      developmentStage: stage,
    };
  }

  /**
   * Determine player's development stage based on age and experience
   */
  public getDevelopmentStage(
    age: number,
    experience: number
  ): DevelopmentStage {
    if (experience === 0 || age <= 22) return 'rookie';
    if (age >= this.config.declineAgeStart) return 'declining';
    if (
      age >= this.config.primeAgeStart &&
      age <= this.config.primeAgeEnd
    ) {
      return 'prime';
    }
    if (age >= 30) return 'veteran';
    return 'developing';
  }

  /**
   * Get development curve for a stage
   */
  public getDevelopmentCurve(stage: DevelopmentStage): DevelopmentCurve {
    const curves: Record<DevelopmentStage, DevelopmentCurve> = {
      rookie: {
        stage: 'rookie',
        growthPotential: 0.8,
        declineRate: 0,
        volatility: 0.4,
      },
      developing: {
        stage: 'developing',
        growthPotential: 0.6,
        declineRate: 0,
        volatility: 0.3,
      },
      prime: {
        stage: 'prime',
        growthPotential: 0.2,
        declineRate: 0.1,
        volatility: 0.1,
      },
      veteran: {
        stage: 'veteran',
        growthPotential: 0.1,
        declineRate: 0.3,
        volatility: 0.2,
      },
      declining: {
        stage: 'declining',
        growthPotential: 0.05,
        declineRate: 0.5,
        volatility: 0.3,
      },
    };

    return curves[stage];
  }

  /**
   * Calculate attribute changes based on development curve
   */
  private calculateAttributeChanges(
    player: DevelopmentPlayer,
    curve: DevelopmentCurve,
    performance?: SeasonPerformance
  ): AttributeChange[] {
    const changes: AttributeChange[] = [];

    for (const [attribute, oldValue] of Object.entries(player.attributes)) {
      const change = this.calculateAttributeChange(
        oldValue,
        curve,
        performance
      );

      const newValue = this.clampAttribute(oldValue + change);

      if (change !== 0) {
        changes.push({
          attribute,
          oldValue,
          newValue,
          change,
        });
      }
    }

    return changes;
  }

  /**
   * Calculate single attribute change
   */
  private calculateAttributeChange(
    currentValue: number,
    curve: DevelopmentCurve,
    performance?: SeasonPerformance
  ): number {
    const baseChange = this.calculateBaseChange(currentValue, curve);

    const performanceBonus = performance
      ? this.calculatePerformanceBonus(performance, curve)
      : 0;

    const totalChange = Math.round(baseChange + performanceBonus);

    return Math.max(
      this.config.minAttributeChange,
      Math.min(this.config.maxAttributeChange, totalChange)
    );
  }

  /**
   * Calculate base attribute change
   */
  private calculateBaseChange(
    currentValue: number,
    curve: DevelopmentCurve
  ): number {
    const potentialGain = (99 - currentValue) * curve.growthPotential * 0.05;
    const ageDecline = currentValue * curve.declineRate * 0.03;

    const randomFactor =
      (Math.random() - 0.5) * 2 * curve.volatility * 2;

    return potentialGain - ageDecline + randomFactor;
  }

  /**
   * Calculate performance bonus
   */
  private calculatePerformanceBonus(
    performance: SeasonPerformance,
    curve: DevelopmentCurve
  ): number {
    const playingTimeBonus = (performance.gamesPlayed / 17) * 0.5;
    const statBonus = performance.statPerformance * 0.3;
    const teamBonus = performance.teamSuccess * 0.2;

    const totalBonus =
      (playingTimeBonus + statBonus + teamBonus) *
      this.config.performanceImpactMultiplier *
      curve.growthPotential;

    return totalBonus;
  }

  /**
   * Clamp attribute value within valid range
   */
  private clampAttribute(value: number): number {
    return Math.max(40, Math.min(99, Math.round(value)));
  }

  /**
   * Calculate new OVR (simplified - should use OVRService in production)
   */
  private calculateNewOVR(
    _position: string,
    attributes: Record<string, number>
  ): number {
    const values = Object.values(attributes);
    if (values.length === 0) return 50;

    const average = values.reduce((sum, val) => sum + val, 0) / values.length;
    return Math.round(average);
  }

  /**
   * Predict future OVR development
   */
  public predictDevelopment(
    player: DevelopmentPlayer,
    yearsAhead: number
  ): Array<{ year: number; predictedOVR: number; stage: DevelopmentStage }> {
    const predictions: Array<{
      year: number;
      predictedOVR: number;
      stage: DevelopmentStage;
    }> = [];

    let currentOVR = player.overallRating;
    let currentAge = player.age;
    let currentExperience = player.experience;

    for (let year = 1; year <= yearsAhead; year++) {
      currentAge++;
      currentExperience++;

      const stage = this.getDevelopmentStage(currentAge, currentExperience);
      const curve = this.getDevelopmentCurve(stage);

      const expectedChange =
        curve.growthPotential * 2 - curve.declineRate * 2;
      currentOVR = Math.round(currentOVR + expectedChange);
      currentOVR = Math.max(40, Math.min(99, currentOVR));

      predictions.push({
        year,
        predictedOVR: currentOVR,
        stage,
      });
    }

    return predictions;
  }

  /**
   * Calculate development potential
   */
  public calculatePotential(player: DevelopmentPlayer): number {
    const stage = this.getDevelopmentStage(player.age, player.experience);
    const curve = this.getDevelopmentCurve(stage);

    const ageBonus = Math.max(0, (25 - player.age) * 2);
    const currentOVR = player.overallRating;
    const roomToGrow = 99 - currentOVR;

    const potential =
      currentOVR +
      roomToGrow * curve.growthPotential * 0.5 +
      ageBonus * 0.1;

    return Math.min(99, Math.round(potential));
  }
}

/**
 * Factory function for creating player development service
 */
export function createPlayerDevelopmentService(
  config?: DevelopmentConfig
): PlayerDevelopmentService {
  return new PlayerDevelopmentService(config);
}

/**
 * Default singleton instance
 */
export const playerDevelopmentService = new PlayerDevelopmentService();
