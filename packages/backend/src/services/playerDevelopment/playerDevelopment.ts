import type { Player } from '@endzone/shared/types/player';
import { eq, sql } from 'drizzle-orm';

import type {
  DevelopmentResult,
  SeasonDevelopmentSummary,
  DevelopmentPrediction,
  PotentialAnalysis,
  DevelopmentPlayer,
  SeasonPerformance,
} from './types';

import { getDatabase } from '@/db/connection';
import { players } from '@/db/schema/schema';
import { playerStatsTrackerService } from '@/services/playerStatsTracker/playerStatsTracker';

/**
 * Player Development Service
 *
 * Handles end-of-season player development based on performance stats
 */
export class PlayerDevelopmentService {
  /**
   * Process end-of-season development for all players
   */
  async processAllPlayersSeasonDevelopment(seasonId: string): Promise<SeasonDevelopmentSummary> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    // Get all players with stats for this season
    const playersWithStats = await db
      .select({
        playerId: sql<string>`player_stats.player_id`,
        playerName: sql<string>`players.first_name || ' ' || players.last_name`,
        position: sql<string>`players.position`,
        currentOVR: sql<number>`players.overall_rating`,
        age: sql<number>`players.age`,
        experience: sql<number>`players.experience`,
      })
      .from(sql`player_stats`)
      .innerJoin(sql`players`, sql`player_stats.player_id = players.id`)
      .where(sql`player_stats.season_id = ${seasonId}`)
      .all();

    const results: DevelopmentResult[] = [];
    let playersImproved = 0;
    let playersDeclined = 0;
    let playersStagnant = 0;

    for (const player of playersWithStats) {
      const stats = await playerStatsTrackerService.getPlayerSeasonStats(player.playerId, seasonId);

      if (!stats || stats.gamesPlayed === 0) {
        // Player had no meaningful participation
        results.push({
          playerId: player.playerId,
          playerName: player.playerName,
          position: player.position,
          oldOVR: player.currentOVR,
          newOVR: player.currentOVR,
          ovrChange: 0,
          performanceRating: 0,
          gamesPlayed: 0,
          reason: 'No games played',
        });
        playersStagnant++;
        continue;
      }

      // Calculate stat impact
      const impact = playerStatsTrackerService.calculateStatImpact(stats, player.position);

      let developmentBonus = impact.developmentBonus;

      // Age-based adjustments
      if (player.age >= 32) {
        // Older players decline faster
        developmentBonus = Math.min(developmentBonus - 1, 0);
      } else if (player.age <= 23) {
        // Young players develop faster
        developmentBonus = Math.max(developmentBonus, 0) + 1;
      }

      // Experience-based adjustments (rookies get extra boost)
      if (player.experience <= 1 && developmentBonus > 0) {
        developmentBonus += 1;
      }

      // Minimum games threshold (need at least 4 games for development)
      if (stats.gamesPlayed < 4) {
        developmentBonus = Math.floor(developmentBonus / 2);
      }

      const newOVR = Math.max(40, Math.min(99, player.currentOVR + developmentBonus));
      const ovrChange = newOVR - player.currentOVR;

      // Update player OVR in database
      if (ovrChange !== 0) {
        await db
          .update(players)
          .set({
            overallRating: newOVR,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(players.id, player.playerId));
      }

      // Track results
      if (ovrChange > 0) playersImproved++;
      else if (ovrChange < 0) playersDeclined++;
      else playersStagnant++;

      let reason = 'No change';
      if (ovrChange > 0) {
        reason = `Improved (+${ovrChange}) - Performance Rating: ${impact.performanceRating}/100`;
      } else if (ovrChange < 0) {
        reason = `Declined (${ovrChange}) - Performance Rating: ${impact.performanceRating}/100`;
      } else if (stats.gamesPlayed < 4) {
        reason = `Insufficient games played (${stats.gamesPlayed})`;
      } else {
        reason = `Maintained - Performance Rating: ${impact.performanceRating}/100`;
      }

      results.push({
        playerId: player.playerId,
        playerName: player.playerName,
        position: player.position,
        oldOVR: player.currentOVR,
        newOVR,
        ovrChange,
        performanceRating: impact.performanceRating,
        gamesPlayed: stats.gamesPlayed,
        reason,
      });
    }

    return {
      seasonId,
      playersProcessed: playersWithStats.length,
      playersImproved,
      playersDeclined,
      playersStagnant,
      results,
    };
  }

  /**
   * Apply aging effects (called at start of new season)
   */
  async applyAgingEffects(): Promise<void> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    // Increment age and experience for all players
    await db
      .update(players)
      .set({
        age: sql`age + 1`,
        experience: sql`experience + 1`,
        updatedAt: new Date().toISOString(),
      })
      .run();

    // Apply age-based decline for players 30+
    const oldPlayers = await db
      .select({
        id: players.id,
        age: players.age,
        overallRating: players.overallRating,
      })
      .from(players)
      .where(sql`age >= 30`)
      .all();

    for (const player of oldPlayers) {
      let decline = 0;

      if (player.age >= 35) {
        decline = -3;
      } else if (player.age >= 33) {
        decline = -2;
      } else if (player.age >= 30) {
        decline = -1;
      }

      if (decline < 0) {
        const newOVR = Math.max(40, player.overallRating + decline);
        await db
          .update(players)
          .set({
            overallRating: newOVR,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(players.id, player.id));
      }
    }
  }

  /**
   * Get development summary for a specific player
   */
  async getPlayerDevelopmentHistory(
    playerId: string,
    seasons: string[]
  ): Promise<DevelopmentResult[]> {
    const results: DevelopmentResult[] = [];

    for (const seasonId of seasons) {
      const stats = await playerStatsTrackerService.getPlayerSeasonStats(playerId, seasonId);

      if (!stats) continue;

      const impact = playerStatsTrackerService.calculateStatImpact(stats, stats.position);

      results.push({
        playerId: stats.playerId,
        playerName: stats.playerName,
        position: stats.position,
        oldOVR: 0, // Would need historical data
        newOVR: 0,
        ovrChange: impact.developmentBonus,
        performanceRating: impact.performanceRating,
        gamesPlayed: stats.gamesPlayed,
        reason: `Season ${seasonId}`,
      });
    }

    return results;
  }

  /**
   * Process season development for a single player
   */
  processSeasonDevelopment(player: DevelopmentPlayer, performance?: SeasonPerformance) {
    // Calculate performance impact
    const performanceRating = performance ? this.calculatePerformanceRating(performance) : 0.5;

    // Determine development stage
    const developmentStage = this.getDevelopmentStage(player.age, player.experience);

    // Calculate OVR change
    const ovrChange = this.estimateOVRChange(
      player.overallRating,
      developmentStage,
      performanceRating
    );

    const newOVR = Math.min(99, Math.max(40, player.overallRating + ovrChange));
    const oldOVR = player.overallRating;

    const attrs = player.attributes;
    const attributeChanges = attrs
      ? Object.keys(attrs).map((attr) => {
          const oldVal = attrs[attr];
          const newVal =
            oldVal != null ? Math.min(99, Math.max(1, oldVal + Math.floor(ovrChange / 2))) : 1;
          return {
            attribute: attr,
            oldValue: oldVal ?? 0,
            newValue: newVal,
            change: Math.floor(ovrChange / 2),
          };
        })
      : [];

    return {
      developmentStage,
      attributeChanges,
      newOVR,
      oldOVR,
    };
  }

  /**
   * Predict player development over multiple years
   */
  predictDevelopment(player: Player, yearsAhead: number = 5): DevelopmentPrediction[] {
    const predictions: DevelopmentPrediction[] = [];
    let currentOVR = player.overallRating;
    let currentAge = player.age;
    let currentExp = player.experience;

    for (let year = 1; year <= yearsAhead; year++) {
      currentAge++;
      currentExp++;

      // Simulate average performance
      const performanceRating = 0.6;
      const stage = this.getDevelopmentStage(currentAge, currentExp);
      const ovrChange = this.estimateOVRChange(currentOVR, stage, performanceRating);

      currentOVR = Math.min(99, Math.max(40, currentOVR + ovrChange));

      predictions.push({
        year,
        age: currentAge,
        experience: currentExp,
        projectedOVR: currentOVR,
        developmentStage: stage,
        stage,
        confidence: this.calculateConfidence(currentAge, currentExp),
      });
    }

    return predictions;
  }

  /**
   * Calculate player potential (ceiling)
   */
  calculatePotential(player: Player): PotentialAnalysis {
    const basePotential = this.calculateBasePotential(
      player.position,
      player.overallRating,
      player.age
    );

    // Young players have higher potential, older players have lower
    // Age penalty increases significantly for players over 28
    const agePenalty = player.age > 28 ? (player.age - 28) * 3 : 0;
    let ceiling = basePotential - agePenalty;

    // For young players, ensure ceiling is at least their current OVR (room to grow)
    // For older players, ceiling can be below current OVR (they're declining)
    if (player.age < 28) {
      ceiling = Math.max(player.overallRating, ceiling);
    }

    ceiling = Math.min(99, Math.max(40, ceiling));

    return {
      currentOVR: player.overallRating,
      potentialCeiling: Math.round(ceiling),
      potentialGrade: this.getPotentialGrade(ceiling),
      yearsToPeak: this.calculateYearsToPeak(player.age, player.experience),
      developmentRisk: this.calculateDevelopmentRisk(player.age, player.experience),
    };
  }

  private calculatePerformanceRating(performance: {
    gamesPlayed: number;
    statPerformance: number;
    teamSuccess: number;
  }): number {
    const { gamesPlayed, statPerformance, teamSuccess } = performance;
    const gamesFactor = Math.min(1, gamesPlayed / 17);
    return statPerformance * 0.5 + teamSuccess * 0.3 + gamesFactor * 0.2;
  }

  getDevelopmentStage(age: number, experience: number): string {
    if (experience === 0) return 'rookie';
    if (age <= 25) return 'developing';
    if (age <= 28) return 'prime';
    if (age <= 32) return 'established';
    return 'veteran';
  }

  getDevelopmentCurve(stage: string) {
    const curves = {
      rookie: { growthPotential: 15, declineRate: 0, peakAge: 26, totalPotential: 90 },
      developing: { growthPotential: 8, declineRate: 0.2, peakAge: 26, totalPotential: 88 },
      prime: { growthPotential: 2, declineRate: 0.3, peakAge: 28, totalPotential: 85 },
      established: { growthPotential: 0, declineRate: 0.5, peakAge: 30, totalPotential: 82 },
      declining: { growthPotential: -5, declineRate: 0.8, peakAge: 32, totalPotential: 75 },
      veteran: { growthPotential: -8, declineRate: 0.9, peakAge: 35, totalPotential: 70 },
    };
    return curves[stage as keyof typeof curves] || curves.prime;
  }

  getAttributeImportance(position: string) {
    const attributeWeights: Record<string, Record<string, number>> = {
      QB: {
        armStrength: 25,
        accuracy: 20,
        vision: 15,
        composure: 10,
        scrambling: 10,
        decisionMaking: 10,
        speed: 5,
        awareness: 5,
      },
      RB: {
        speed: 25,
        power: 20,
        elusiveness: 15,
        vision: 10,
        strength: 10,
        agility: 10,
        catching: 5,
        blocking: 5,
      },
      WR: {
        speed: 25,
        catching: 20,
        agility: 15,
        routeRunning: 10,
        strength: 10,
        jumping: 10,
        awareness: 5,
        blocking: 5,
      },
      TE: {
        catching: 20,
        blocking: 20,
        strength: 15,
        speed: 10,
        agility: 10,
        awareness: 10,
        routeRunning: 10,
        toughness: 5,
      },
      OL: {
        strength: 25,
        blocking: 20,
        awareness: 15,
        agility: 10,
        speed: 10,
        toughness: 10,
        technique: 5,
        endurance: 5,
      },
      DL: {
        strength: 25,
        power: 20,
        speed: 15,
        agility: 10,
        awareness: 10,
        tackling: 10,
        endurance: 5,
        technique: 5,
      },
      LB: {
        speed: 20,
        agility: 15,
        awareness: 15,
        tackling: 15,
        strength: 10,
        vision: 10,
        coverage: 10,
        endurance: 5,
      },
      DB: {
        speed: 25,
        agility: 20,
        awareness: 15,
        coverage: 15,
        tackling: 10,
        strength: 5,
        jumping: 5,
        endurance: 5,
      },
    };
    const weights = attributeWeights[position] || {};
    return Object.entries(weights)
      .map(([attribute, weight]) => ({ attribute, weight }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 6);
  }

  private estimateOVRChange(_currentOVR: number, stage: string, performanceRating: number): number {
    const baseChange = (performanceRating - 0.5) * 3;
    const stageModifiers: Record<string, number> = {
      rookie: 3,
      developing: 2,
      prime: 1,
      established: 0.5,
      veteran: 0.2,
    };
    return baseChange * (stageModifiers[stage] || 1);
  }

  private calculateConfidence(age: number, experience: number): number {
    if (experience < 2) return 0.6; // Rookies are unpredictable
    if (age > 30) return 0.8; // Veterans are more predictable
    return 0.7;
  }

  private calculateBasePotential(position: string, currentOVR: number, age: number): number {
    const positionCeilings: Record<string, number> = {
      QB: 95,
      RB: 88,
      WR: 92,
      TE: 85,
      OL: 80,
      DL: 88,
      LB: 85,
      DB: 90,
      K: 75,
      P: 75,
    };
    const baseCeiling = positionCeilings[position] || 85;
    const ageDecline = Math.max(0, (age - 22) * 0.5);

    // For young players, use the higher of current + growth or ceiling
    // For older players (30+), cap at current OVR as they've likely peaked
    if (age >= 30) {
      return Math.max(currentOVR, baseCeiling - ageDecline);
    }

    return Math.max(currentOVR + 5, baseCeiling - ageDecline);
  }

  private getPotentialGrade(ceiling: number): string {
    if (ceiling >= 90) return 'Elite';
    if (ceiling >= 85) return 'Excellent';
    if (ceiling >= 80) return 'Good';
    if (ceiling >= 75) return 'Average';
    return 'Limited';
  }

  private calculateYearsToPeak(age: number, experience: number): number {
    if (experience === 0) return 3; // Rookies take time
    return Math.max(0, 25 - age);
  }

  private calculateDevelopmentRisk(age: number, experience: number): number {
    if (experience === 0) return 0.7; // High risk for rookies
    if (age > 28) return 0.8; // Higher risk for older players
    return 0.3;
  }
}

// Export singleton instance
export const playerDevelopmentService = new PlayerDevelopmentService();

// Factory function for testing
export function createPlayerDevelopmentService() {
  return playerDevelopmentService;
}

// Export types
export * from './types';
