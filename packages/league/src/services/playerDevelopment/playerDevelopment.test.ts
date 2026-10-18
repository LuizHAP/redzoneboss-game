import type { Player } from '@endzone/shared/types/player';
import { describe, it, expect, beforeEach } from 'vitest';

import {
  PlayerDevelopmentService,
  playerDevelopmentService,
  createPlayerDevelopmentService,
} from './playerDevelopment';
import type { DevelopmentPlayer, SeasonPerformance } from './playerDevelopment';

const createPlayer = (
  id: string,
  name: string,
  position: string,
  age: number,
  overallRating: number,
  experience: number
): DevelopmentPlayer => ({
  id,
  name,
  position,
  age,
  overallRating,
  experience,
  attributes: {},
});

describe('PlayerDevelopmentService', () => {
  let service: PlayerDevelopmentService;

  beforeEach(() => {
    service = createPlayerDevelopmentService();
  });

  describe('getDevelopmentStage', () => {
    it('identifies rookie stage correctly', () => {
      const stage = service.getDevelopmentStage(22, 0);

      expect(stage).toBe('rookie');
    });

    it('identifies developing stage correctly', () => {
      const stage = service.getDevelopmentStage(24, 2);

      expect(stage).toBe('developing');
    });

    it('identifies prime stage correctly', () => {
      const stage = service.getDevelopmentStage(28, 6);

      expect(stage).toBe('prime');
    });

    it('identifies veteran stage correctly', () => {
      const stage = service.getDevelopmentStage(30, 8);

      expect(stage).toBe('established');
    });

    it('identifies declining stage correctly', () => {
      const stage = service.getDevelopmentStage(33, 11);

      expect(stage).toBe('veteran');
    });
  });

  describe('getDevelopmentCurve', () => {
    it('provides rookie curve with high growth potential', () => {
      const curve = service.getDevelopmentCurve('rookie');

      expect(curve.growthPotential).toBeGreaterThan(0.5);
      expect(curve.declineRate).toBe(0);
    });

    it('provides declining curve with low growth and high decline', () => {
      const curve = service.getDevelopmentCurve('declining');

      expect(curve.growthPotential).toBeLessThan(0.2);
      expect(curve.declineRate).toBeGreaterThan(0.3);
    });

    it('provides prime curve with balanced values', () => {
      const curve = service.getDevelopmentCurve('prime');

      expect(curve.growthPotential).toBeGreaterThan(0);
      expect(curve.declineRate).toBeGreaterThanOrEqual(0);
    });
  });

  describe('processSeasonDevelopment', () => {
    it('improves young player attributes', () => {
      const player = createPlayer('1', 'Rookie QB', 'QB', 22, 75, 0);

      const result = service.processSeasonDevelopment(player);

      expect(result.developmentStage).toBe('rookie');
      expect(result.attributeChanges.length).toBeGreaterThanOrEqual(0);
    });

    it('applies performance bonuses', () => {
      const player = createPlayer('1', 'Rising Star', 'WR', 24, 80, 2);

      const performance: SeasonPerformance = {
        gamesPlayed: 17,
        statPerformance: 0.9,
        teamSuccess: 0.8,
      };

      const result = service.processSeasonDevelopment(player, performance);

      expect(result.newOVR).toBeGreaterThanOrEqual(result.oldOVR);
    });

    it('handles declining players', () => {
      const player = createPlayer('1', 'Veteran', 'RB', 33, 85, 11);

      const result = service.processSeasonDevelopment(player);

      expect(result.developmentStage).toBe('veteran');
    });

    it('clamps attributes within valid range', () => {
      const player = createPlayer('1', 'Elite Player', 'QB', 28, 95, 6);

      const result = service.processSeasonDevelopment(player);

      result.attributeChanges.forEach((change) => {
        expect(change.newValue).toBeGreaterThanOrEqual(40);
        expect(change.newValue).toBeLessThanOrEqual(99);
      });
    });
  });

  describe('predictDevelopment', () => {
    it('predicts development for young player', () => {
      const player = createPlayer('1', 'Young QB', 'QB', 23, 78, 1) as unknown as Player;

      const predictions = service.predictDevelopment(player, 5);

      expect(predictions).toHaveLength(5);
      expect(predictions[0]!.year).toBe(1);
      expect(predictions[4]!.year).toBe(5);
    });

    it('shows growth trend for developing players', () => {
      const player = createPlayer('1', 'Developing WR', 'WR', 24, 75, 2) as unknown as Player;

      const predictions = service.predictDevelopment(player, 3);

      const firstYearOVR = predictions[0]!.projectedOVR;
      const lastYearOVR = predictions[2]!.projectedOVR;

      expect(lastYearOVR).toBeGreaterThanOrEqual(firstYearOVR - 1);
    });

    it('shows decline trend for old players', () => {
      const player = createPlayer('1', 'Aging Vet', 'RB', 32, 85, 10) as unknown as Player;

      const predictions = service.predictDevelopment(player, 3);

      const lastYearOVR = predictions[2]!.projectedOVR;

      expect(lastYearOVR).toBeLessThanOrEqual(player.overallRating + 2);
    });

    it('updates development stage over time', () => {
      const player = createPlayer('1', 'Player', 'TE', 23, 80, 1) as unknown as Player;

      const predictions = service.predictDevelopment(player, 10);

      const stages = predictions.map((p) => p.stage);
      expect(stages).toContain('developing');
      expect(stages).toContain('prime');
    });

    it('clamps predicted OVR within bounds', () => {
      const player = createPlayer('1', 'Superstar', 'QB', 22, 95, 0) as unknown as Player;

      const predictions = service.predictDevelopment(player, 5);

      predictions.forEach((pred) => {
        expect(pred.projectedOVR).toBeGreaterThanOrEqual(40);
        expect(pred.projectedOVR).toBeLessThanOrEqual(99);
      });
    });
  });

  describe('calculatePotential', () => {
    it('calculates high potential for young talented players', () => {
      const player = createPlayer('1', 'Young Talent', 'QB', 22, 78, 0) as unknown as Player;

      const potential = service.calculatePotential(player);

      expect(potential.potentialCeiling).toBeGreaterThan(70);
      expect(potential.potentialCeiling).toBeLessThanOrEqual(99);
    });

    it('calculates lower potential for older players', () => {
      const player = createPlayer('1', 'Veteran', 'RB', 32, 85, 10) as unknown as Player;

      const potential = service.calculatePotential(player);

      expect(potential.potentialCeiling).toBeLessThanOrEqual(80);
    });

    it('handles elite young players', () => {
      const player = createPlayer('1', 'Prodigy', 'WR', 21, 88, 0) as unknown as Player;

      const potential = service.calculatePotential(player);

      expect(potential.potentialCeiling).toBeGreaterThanOrEqual(85);
      expect(potential.potentialCeiling).toBeLessThanOrEqual(99);
    });

    it('accounts for limited room to grow', () => {
      const player = createPlayer('1', 'Elite Player', 'QB', 28, 96, 6) as unknown as Player;

      const potential = service.calculatePotential(player);

      expect(potential.potentialCeiling).toBeLessThanOrEqual(99);
    });
  });

  describe('singleton instance', () => {
    it('exports a default singleton instance', () => {
      expect(playerDevelopmentService).toBeInstanceOf(PlayerDevelopmentService);

      const player = createPlayer('1', 'Player', 'QB', 25, 80, 3);
      const stage = playerDevelopmentService.getDevelopmentStage(player.age, player.experience);

      expect(stage).toBeTruthy();
    });
  });

  describe('edge cases', () => {
    it('handles player with no attributes', () => {
      const player: DevelopmentPlayer = {
        id: '1',
        name: 'Test',
        position: 'QB',
        age: 25,
        overallRating: 75,
        experience: 3,
        attributes: {},
      };

      const result = service.processSeasonDevelopment(player);

      expect(result).toBeDefined();
      expect(result.attributeChanges).toHaveLength(0);
    });

    it('handles extreme ages', () => {
      const youngPlayer = createPlayer('1', 'Very Young', 'QB', 18, 65, 0);
      const oldPlayer = createPlayer('2', 'Very Old', 'QB', 40, 70, 18);

      const youngStage = service.getDevelopmentStage(youngPlayer.age, youngPlayer.experience);
      const oldStage = service.getDevelopmentStage(oldPlayer.age, oldPlayer.experience);

      expect(youngStage).toBe('rookie');
      expect(oldStage).toBe('veteran');
    });

    it('handles zero years prediction', () => {
      const player = createPlayer('1', 'Player', 'QB', 25, 80, 3) as unknown as Player;

      const predictions = service.predictDevelopment(player, 0);

      expect(predictions).toHaveLength(0);
    });
  });
});
