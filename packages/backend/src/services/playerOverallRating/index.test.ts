import { describe, it, expect, beforeEach } from 'vitest';
import {
  PlayerOverallRatingService,
  createPlayerOverallRatingService,
  playerOVRService,
} from './index';
import type { PlayerAttributes, Position } from './types';

describe('PlayerOverallRatingService', () => {
  let service: PlayerOverallRatingService;

  beforeEach(() => {
    service = createPlayerOverallRatingService();
  });

  describe('calculateOVR', () => {
    it('calculates QB OVR correctly with elite attributes', () => {
      const qbAttributes: PlayerAttributes = {
        armStrength: 95,
        accuracy: 92,
        vision: 88,
        composure: 90,
        scrambling: 75,
        decisionMaking: 85,
      };

      const ovr = service.calculateOVR('QB', qbAttributes);

      expect(ovr).toBeGreaterThanOrEqual(85);
      expect(ovr).toBeLessThanOrEqual(95);
    });

    it('calculates RB OVR correctly with balanced attributes', () => {
      const rbAttributes: PlayerAttributes = {
        speed: 85,
        power: 80,
        vision: 75,
        elusiveness: 82,
        catching: 70,
        passBlocking: 60,
      };

      const ovr = service.calculateOVR('RB', rbAttributes);

      expect(ovr).toBeGreaterThanOrEqual(70);
      expect(ovr).toBeLessThanOrEqual(85);
    });

    it('calculates WR OVR correctly emphasizing key attributes', () => {
      const wrAttributes: PlayerAttributes = {
        speed: 90,
        routeRunning: 88,
        catching: 92,
        release: 85,
        yac: 80,
        jumpBall: 75,
      };

      const ovr = service.calculateOVR('WR', wrAttributes);

      expect(ovr).toBeGreaterThanOrEqual(80);
      expect(ovr).toBeLessThanOrEqual(92);
    });

    it('handles missing attributes with default value of 50', () => {
      const incompleteAttributes: PlayerAttributes = {
        speed: 80,
        routeRunning: 85,
      };

      const ovr = service.calculateOVR('WR', incompleteAttributes);

      expect(ovr).toBeGreaterThanOrEqual(40);
      expect(ovr).toBeLessThanOrEqual(99);
    });

    it('clamps OVR to minimum rating of 40', () => {
      const poorAttributes: PlayerAttributes = {
        armStrength: 30,
        accuracy: 35,
        vision: 32,
        composure: 30,
        scrambling: 25,
        decisionMaking: 28,
      };

      const ovr = service.calculateOVR('QB', poorAttributes);

      expect(ovr).toBeGreaterThanOrEqual(40);
    });

    it('clamps OVR to maximum rating of 99', () => {
      const perfectAttributes: PlayerAttributes = {
        armStrength: 100,
        accuracy: 100,
        vision: 100,
        composure: 100,
        scrambling: 100,
        decisionMaking: 100,
      };

      const ovr = service.calculateOVR('QB', perfectAttributes);

      expect(ovr).toBeLessThanOrEqual(99);
    });

    it('rounds OVR to integer by default', () => {
      const attributes: PlayerAttributes = {
        kickPower: 87,
        accuracy: 89,
        clutch: 85,
      };

      const ovr = service.calculateOVR('K', attributes);

      expect(Number.isInteger(ovr)).toBe(true);
    });
  });

  describe('calculateOVRWithBreakdown', () => {
    it('provides detailed breakdown of attribute contributions', () => {
      const qbAttributes: PlayerAttributes = {
        armStrength: 90,
        accuracy: 95,
        vision: 85,
        composure: 88,
        scrambling: 70,
        decisionMaking: 82,
      };

      const result = service.calculateOVRWithBreakdown('QB', qbAttributes);

      expect(result.breakdown).toHaveLength(6);
      expect(result.breakdown[0]).toHaveProperty('attributeName');
      expect(result.breakdown[0]).toHaveProperty('value');
      expect(result.breakdown[0]).toHaveProperty('weight');
      expect(result.breakdown[0]).toHaveProperty('contribution');

      // Verify accuracy has highest weight (0.30)
      const accuracyBreakdown = result.breakdown.find(
        (b) => b.attributeName === 'accuracy'
      );
      expect(accuracyBreakdown?.weight).toBe(0.30);
    });

    it('calculates contributions correctly', () => {
      const attributes: PlayerAttributes = {
        kickPower: 80,
        accuracy: 90,
        clutch: 75,
      };

      const result = service.calculateOVRWithBreakdown('K', attributes);

      const accuracyBreakdown = result.breakdown.find(
        (b) => b.attributeName === 'accuracy'
      );

      // accuracy weight is 0.50 for kickers
      expect(accuracyBreakdown?.contribution).toBe(90 * 0.50);
    });
  });

  describe('calculateBatchOVR', () => {
    it('calculates OVR for multiple players', () => {
      const players: Array<{ position: Position; attributes: PlayerAttributes }> = [
        {
          position: 'QB',
          attributes: {
            armStrength: 90,
            accuracy: 92,
            vision: 88,
            composure: 90,
            scrambling: 75,
            decisionMaking: 85,
          } as PlayerAttributes,
        },
        {
          position: 'RB',
          attributes: {
            speed: 85,
            power: 80,
            vision: 75,
            elusiveness: 82,
            catching: 70,
            passBlocking: 60,
          } as PlayerAttributes,
        },
      ];

      const ovrs = service.calculateBatchOVR(players);

      expect(ovrs).toHaveLength(2);
      expect(ovrs[0]).toBeGreaterThanOrEqual(40);
      expect(ovrs[0]).toBeLessThanOrEqual(99);
      expect(ovrs[1]).toBeGreaterThanOrEqual(40);
      expect(ovrs[1]).toBeLessThanOrEqual(99);
    });
  });

  describe('getAttributeImportance', () => {
    it('returns attributes sorted by weight for QB', () => {
      const importance = service.getAttributeImportance('QB');

      expect(importance).toHaveLength(6);
      expect(importance[0].attribute).toBe('accuracy');
      expect(importance[0].weight).toBe(0.30);
      expect(importance[1].attribute).toBe('vision');
      expect(importance[1].weight).toBe(0.20);
    });

    it('returns attributes sorted by weight for RB', () => {
      const importance = service.getAttributeImportance('RB');

      expect(importance).toHaveLength(6);
      // RB has multiple 0.20 weights, so we just check the structure
      expect(importance[0].weight).toBeGreaterThanOrEqual(
        importance[importance.length - 1].weight
      );
    });
  });

  describe('singleton instance', () => {
    it('exports a default singleton instance', () => {
      expect(playerOVRService).toBeInstanceOf(PlayerOverallRatingService);

      const ovr1 = playerOVRService.calculateOVR('QB', {
        armStrength: 85,
        accuracy: 90,
        vision: 88,
        composure: 85,
        scrambling: 70,
        decisionMaking: 80,
      });

      expect(ovr1).toBeGreaterThanOrEqual(40);
      expect(ovr1).toBeLessThanOrEqual(99);
    });
  });

  describe('edge cases', () => {
    it('throws error for unsupported position', () => {
      expect(() => {
        service.calculateOVR('INVALID' as any, {});
      }).toThrow('No OVR weights defined for position');
    });

    it('handles all offensive line positions', () => {
      const olAttributes: PlayerAttributes = {
        runBlocking: 85,
        passBlocking: 88,
        strength: 90,
        awareness: 82,
      };

      const positions = ['LT', 'LG', 'C', 'RG', 'RT'] as const;

      positions.forEach((position) => {
        const ovr = service.calculateOVR(position, olAttributes);
        expect(ovr).toBeGreaterThanOrEqual(40);
        expect(ovr).toBeLessThanOrEqual(99);
      });
    });

    it('handles all defensive positions', () => {
      const defAttributes: PlayerAttributes = {
        passRush: 85,
        runStop: 82,
        strength: 88,
        speed: 80,
        tackling: 85,
        coverage: 78,
        awareness: 80,
        ballHawk: 75,
        press: 70,
      };

      const positions = [
        'DE',
        'DT',
        'NT',
        'OLB',
        'ILB',
        'MLB',
        'CB',
        'FS',
        'SS',
      ] as const;

      positions.forEach((position) => {
        const ovr = service.calculateOVR(position, defAttributes);
        expect(ovr).toBeGreaterThanOrEqual(40);
        expect(ovr).toBeLessThanOrEqual(99);
      });
    });
  });
});
