import { POSITION_WEIGHTS } from '@endzone/league/services/playerOverallRating/config';
import type { Position } from '@endzone/league/services/playerOverallRating/types';

import type { GeneratedPlayer } from './types';

import { playerOVRService } from '@/services/playerOverallRating/playerOverallRating';

/**
 * Service for generating realistic player attributes and OVR
 */
export class PlayerGeneratorService {
  /**
   * Generate player with realistic attributes and calculated OVR
   */
  public generatePlayer(position: Position, targetOVR?: number): GeneratedPlayer {
    const attributes = this.generateAttributes(position, targetOVR);
    const overallRating = playerOVRService.calculateOVR(position, attributes);

    return {
      position,
      attributes,
      overallRating,
    };
  }

  /**
   * Generate attributes for a position
   */
  private generateAttributes(position: Position, targetOVR?: number): Record<string, number> {
    const weights = POSITION_WEIGHTS[position];
    if (!weights) {
      throw new Error(`No weights defined for position: ${position}`);
    }

    const attributes: Record<string, number> = {};
    const attributeNames = Object.keys(weights);

    if (targetOVR) {
      // Generate attributes that will result in approximately target OVR
      for (const attr of attributeNames) {
        const variance = this.randomInt(-5, 5);
        attributes[attr] = Math.max(40, Math.min(99, targetOVR + variance));
      }
    } else {
      // Generate random attributes
      for (const attr of attributeNames) {
        attributes[attr] = this.randomInt(50, 90);
      }
    }

    return attributes;
  }

  /**
   * Generate attributes for rookie (lower ratings with growth potential)
   * Madden-style distribution: 60-75 OVR for rookies
   */
  public generateRookiePlayer(position: Position): GeneratedPlayer {
    const rookieTarget = this.randomInt(60, 75);
    return this.generatePlayer(position, rookieTarget);
  }

  /**
   * Generate attributes for veteran (higher ratings, consistent)
   * Madden-style distribution: 75-88 OVR for veterans (most NFL players)
   */
  public generateVeteranPlayer(position: Position): GeneratedPlayer {
    const veteranTarget = this.randomInt(75, 88);
    return this.generatePlayer(position, veteranTarget);
  }

  /**
   * Generate attributes for star player (elite ratings - rare)
   * Madden-style distribution: 85-95 OVR for elite players
   */
  public generateStarPlayer(position: Position): GeneratedPlayer {
    const starTarget = this.randomInt(85, 95);
    return this.generatePlayer(position, starTarget);
  }

  /**
   * Generate attributes for average NFL player
   * Madden-style distribution: 70-82 OVR for regular starters/backups
   */
  public generateRegularPlayer(position: Position): GeneratedPlayer {
    const regularTarget = this.randomInt(70, 82);
    return this.generatePlayer(position, regularTarget);
  }

  /**
   * Generate random integer between min and max (inclusive)
   */
  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Batch generate players
   */
  public generatePlayers(count: number, position: Position, targetOVR?: number): GeneratedPlayer[] {
    const players: GeneratedPlayer[] = [];

    for (let i = 0; i < count; i++) {
      players.push(this.generatePlayer(position, targetOVR));
    }

    return players;
  }
}

/**
 * Factory function
 */
export function createPlayerGeneratorService(): PlayerGeneratorService {
  return new PlayerGeneratorService();
}

/**
 * Default singleton instance
 */
export const playerGeneratorService = new PlayerGeneratorService();
