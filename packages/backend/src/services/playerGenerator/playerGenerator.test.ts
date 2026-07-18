import { describe, it, expect, beforeEach } from 'vitest';

import {
  PlayerGeneratorService,
  createPlayerGeneratorService,
  playerGeneratorService,
} from './playerGenerator';

describe('PlayerGeneratorService', () => {
  let service: PlayerGeneratorService;

  beforeEach(() => {
    service = createPlayerGeneratorService();
  });

  describe('generatePlayer', () => {
    it('generates a player with valid structure', () => {
      const player = service.generatePlayer('QB');

      expect(player).toHaveProperty('position');
      expect(player).toHaveProperty('attributes');
      expect(player).toHaveProperty('overallRating');
      expect(player.position).toBe('QB');
      expect(typeof player.overallRating).toBe('number');
    });

    it('generates QB with correct attributes', () => {
      const player = service.generatePlayer('QB');

      expect(player.attributes).toHaveProperty('armStrength');
      expect(player.attributes).toHaveProperty('accuracy');
      expect(player.attributes).toHaveProperty('vision');
      expect(player.attributes).toHaveProperty('composure');
      expect(player.attributes).toHaveProperty('scrambling');
      expect(player.attributes).toHaveProperty('decisionMaking');
    });

    it('generates RB with correct attributes', () => {
      const player = service.generatePlayer('RB');

      expect(player.attributes).toHaveProperty('speed');
      expect(player.attributes).toHaveProperty('power');
      expect(player.attributes).toHaveProperty('vision');
      expect(player.attributes).toHaveProperty('elusiveness');
      expect(player.attributes).toHaveProperty('catching');
      expect(player.attributes).toHaveProperty('passBlocking');
    });

    it('generates WR with correct attributes', () => {
      const player = service.generatePlayer('WR');

      expect(player.attributes).toHaveProperty('speed');
      expect(player.attributes).toHaveProperty('routeRunning');
      expect(player.attributes).toHaveProperty('catching');
      expect(player.attributes).toHaveProperty('release');
      expect(player.attributes).toHaveProperty('yac');
      expect(player.attributes).toHaveProperty('jumpBall');
    });

    it('generates player with target OVR within expected range', () => {
      const targetOVR = 80;
      const player = service.generatePlayer('WR', targetOVR);

      expect(player.overallRating).toBeGreaterThan(targetOVR - 10);
      expect(player.overallRating).toBeLessThan(targetOVR + 10);
    });

    it('clamps attributes to valid range when using target OVR', () => {
      const player = service.generatePlayer('QB', 50);

      Object.values(player.attributes).forEach((attr) => {
        expect(attr).toBeGreaterThanOrEqual(40);
        expect(attr).toBeLessThanOrEqual(99);
      });
    });

    it('throws error for unsupported position', () => {
      expect(() => {
        service.generatePlayer('INVALID' as never);
      }).toThrow('No weights defined for position');
    });
  });

  describe('generateRookiePlayer', () => {
    it('generates rookie with OVR in expected range', () => {
      const player = service.generateRookiePlayer('QB');

      // Target is 60-75, but random variance can push it slightly outside
      expect(player.overallRating).toBeGreaterThan(55);
      expect(player.overallRating).toBeLessThan(80);
    });

    it('generates rookie with valid attributes', () => {
      const player = service.generateRookiePlayer('RB');

      Object.values(player.attributes).forEach((attr) => {
        expect(attr).toBeGreaterThanOrEqual(40);
        expect(attr).toBeLessThanOrEqual(99);
      });
    });

    it('generates different rookies on multiple calls', () => {
      const rookie1 = service.generateRookiePlayer('WR');
      const rookie2 = service.generateRookiePlayer('WR');

      // Random generation should produce different results
      const attributesDifferent = Object.keys(rookie1.attributes).some(
        (key) => rookie1.attributes[key] !== rookie2.attributes[key]
      );

      expect(attributesDifferent).toBe(true);
    });
  });

  describe('generateVeteranPlayer', () => {
    it('generates veteran with OVR in expected range', () => {
      const player = service.generateVeteranPlayer('QB');

      // Target is 75-88, but random variance can push it slightly outside
      expect(player.overallRating).toBeGreaterThan(65);
      expect(player.overallRating).toBeLessThan(95);
    });
  });

  describe('generateStarPlayer', () => {
    it('generates star with OVR in elite range', () => {
      // Flakiness fix: generateStarPlayer picks a target OVR in [85, 95], then
      // generateAttributes adds independent +/-5 noise to EACH attribute
      // before calculateOVR aggregates them — so the final overallRating can
      // legitimately land a few points outside the [85, 95] target window.
      // Sample several players instead of asserting a single random draw
      // falls in the tight target range.
      const players = Array.from({ length: 20 }, () => service.generateStarPlayer('QB'));

      for (const player of players) {
        expect(player.overallRating).toBeGreaterThanOrEqual(80);
        expect(player.overallRating).toBeLessThanOrEqual(99);
      }

      const avgRating = players.reduce((sum, p) => sum + p.overallRating, 0) / players.length;
      expect(avgRating).toBeGreaterThanOrEqual(85);
      expect(avgRating).toBeLessThanOrEqual(95);
    });

    it('generates star with elite attributes', () => {
      const player = service.generateStarPlayer('WR');

      const avgAttribute =
        Object.values(player.attributes).reduce((sum, val) => sum + val, 0) /
        Object.keys(player.attributes).length;

      expect(avgAttribute).toBeGreaterThan(75);
    });
  });

  describe('generateRegularPlayer', () => {
    it('generates regular player with OVR in average range', () => {
      const player = service.generateRegularPlayer('QB');

      // The target is 70-82, but due to random variance (-5 to +5) and OVR calculation,
      // the actual may be slightly outside this range
      expect(player.overallRating).toBeGreaterThan(60);
      expect(player.overallRating).toBeLessThan(90);
    });
  });

  describe('generatePlayers', () => {
    it('generates specified number of players', () => {
      const players = service.generatePlayers(5, 'RB');

      expect(players).toHaveLength(5);
    });

    it('generates all players with correct position', () => {
      const players = service.generatePlayers(10, 'WR');

      players.forEach((player) => {
        expect(player.position).toBe('WR');
      });
    });

    it('generates all players with target OVR when specified', () => {
      const targetOVR = 85;
      const players = service.generatePlayers(5, 'QB', targetOVR);

      players.forEach((player) => {
        expect(player.overallRating).toBeGreaterThan(targetOVR - 10);
        expect(player.overallRating).toBeLessThan(targetOVR + 10);
      });
    });

    it('generates unique players', () => {
      const players = service.generatePlayers(10, 'RB');

      const uniqueOVRs = new Set(players.map((p) => p.overallRating));
      expect(uniqueOVRs.size).toBeGreaterThan(1);
    });
  });

  describe('defensive positions', () => {
    it('generates DE with correct attributes', () => {
      const player = service.generatePlayer('DE');

      expect(player.attributes).toHaveProperty('passRush');
      expect(player.attributes).toHaveProperty('runStop');
      expect(player.attributes).toHaveProperty('strength');
      expect(player.attributes).toHaveProperty('speed');
      expect(player.attributes).toHaveProperty('changeOfDirection');
    });

    it('generates CB with correct attributes', () => {
      const player = service.generatePlayer('CB');

      expect(player.attributes).toHaveProperty('coverage');
      expect(player.attributes).toHaveProperty('speed');
      expect(player.attributes).toHaveProperty('ballHawk');
      expect(player.attributes).toHaveProperty('press');
      expect(player.attributes).toHaveProperty('changeOfDirection');
    });

    it('generates all defensive positions', () => {
      const positions = ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'] as const;

      positions.forEach((position) => {
        const player = service.generatePlayer(position);
        expect(player.position).toBe(position);
        expect(player.overallRating).toBeGreaterThanOrEqual(40);
        expect(player.overallRating).toBeLessThanOrEqual(99);
      });
    });
  });

  describe('offensive line positions', () => {
    it('generates all offensive line positions', () => {
      const positions = ['LT', 'LG', 'C', 'RG', 'RT'] as const;

      positions.forEach((position) => {
        const player = service.generatePlayer(position);
        expect(player.position).toBe(position);
        expect(player.attributes).toHaveProperty('runBlocking');
        expect(player.attributes).toHaveProperty('passBlocking');
        expect(player.attributes).toHaveProperty('strength');
      });
    });
  });

  describe('special teams', () => {
    it('generates K with correct attributes', () => {
      const player = service.generatePlayer('K');

      expect(player.attributes).toHaveProperty('kickPower');
      expect(player.attributes).toHaveProperty('accuracy');
      expect(player.attributes).toHaveProperty('clutch');
    });

    it('generates P with correct attributes', () => {
      const player = service.generatePlayer('P');

      expect(player.attributes).toHaveProperty('kickPower');
      expect(player.attributes).toHaveProperty('accuracy');
      expect(player.attributes).toHaveProperty('hangTime');
    });
  });

  describe('singleton instance', () => {
    it('exports a default singleton instance', () => {
      expect(playerGeneratorService).toBeInstanceOf(PlayerGeneratorService);

      const player = playerGeneratorService.generatePlayer('QB');

      expect(player).toHaveProperty('position');
      expect(player).toHaveProperty('attributes');
      expect(player).toHaveProperty('overallRating');
    });
  });

  describe('attribute bounds', () => {
    it('keeps all attributes within valid range', () => {
      const positions = ['QB', 'RB', 'WR', 'TE', 'DE', 'MLB', 'CB', 'K'] as const;

      positions.forEach((position) => {
        const player = service.generatePlayer(position);

        Object.values(player.attributes).forEach((attr) => {
          expect(attr).toBeGreaterThanOrEqual(50);
          expect(attr).toBeLessThanOrEqual(90);
        });
      });
    });
  });
});
