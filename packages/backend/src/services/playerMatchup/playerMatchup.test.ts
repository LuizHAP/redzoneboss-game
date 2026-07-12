import { describe, it, expect, beforeEach } from 'vitest';

import {
  PlayerMatchupService,
  createPlayerMatchupService,
  playerMatchupService,
} from './playerMatchup';
import type { MatchupPlayer } from './types';

describe('PlayerMatchupService', () => {
  let service: PlayerMatchupService;

  const createPlayer = (
    id: string,
    name: string,
    position: string,
    ovr: number
  ): MatchupPlayer => ({
    id,
    name,
    position,
    overallRating: ovr,
  });

  beforeEach(() => {
    service = createPlayerMatchupService();
  });

  describe('calculateMatchup', () => {
    it('identifies offensive advantage correctly', () => {
      const wr = createPlayer('1', 'Elite WR', 'WR', 92);
      const cb = createPlayer('2', 'Average CB', 'CB', 75);

      const result = service.calculateMatchup(wr, cb);

      expect(result.advantage).toBe('offense');
      expect(result.ovrDifference).toBe(17);
      expect(result.predictedWinProbability).toBeGreaterThan(0.5);
    });

    it('identifies defensive advantage correctly', () => {
      const wr = createPlayer('1', 'Rookie WR', 'WR', 68);
      const cb = createPlayer('2', 'Elite CB', 'CB', 90);

      const result = service.calculateMatchup(wr, cb);

      expect(result.advantage).toBe('defense');
      expect(result.ovrDifference).toBe(-22);
      expect(result.predictedWinProbability).toBeLessThan(0.5);
    });

    it('identifies even matchup correctly', () => {
      const wr = createPlayer('1', 'WR', 'WR', 82);
      const cb = createPlayer('2', 'CB', 'CB', 80);

      const result = service.calculateMatchup(wr, cb);

      expect(result.advantage).toBe('even');
      expect(Math.abs(result.ovrDifference)).toBeLessThan(5);
    });

    it('calculates advantage percentage correctly', () => {
      const wr = createPlayer('1', 'WR', 'WR', 90);
      const cb = createPlayer('2', 'CB', 'CB', 70);

      const result = service.calculateMatchup(wr, cb);

      expect(result.advantagePercentage).toBeGreaterThan(0);
      expect(result.advantagePercentage).toBeLessThanOrEqual(100);
    });

    it('calculates win probability within bounds', () => {
      const wr = createPlayer('1', 'WR', 'WR', 95);
      const cb = createPlayer('2', 'CB', 'CB', 45);

      const result = service.calculateMatchup(wr, cb);

      expect(result.predictedWinProbability).toBeGreaterThanOrEqual(0);
      expect(result.predictedWinProbability).toBeLessThanOrEqual(1);
    });
  });

  describe('analyzeMatchup', () => {
    it('provides detailed analysis for favorable matchup', () => {
      const wr = createPlayer('1', 'Elite WR', 'WR', 92);
      const cb = createPlayer('2', 'Weak CB', 'CB', 70);

      const analysis = service.analyzeMatchup(wr, cb);

      expect(analysis.matchup.advantage).toBe('offense');
      expect(analysis.keyFactors.length).toBeGreaterThan(0);
      expect(analysis.recommendation).toContain('matchup');
    });

    it('provides caution for unfavorable matchup', () => {
      const wr = createPlayer('1', 'Rookie WR', 'WR', 65);
      const cb = createPlayer('2', 'Elite CB', 'CB', 95);

      const analysis = service.analyzeMatchup(wr, cb);

      expect(analysis.matchup.advantage).toBe('defense');
      expect(analysis.recommendation).toBeTruthy();
    });

    it('identifies even matchups', () => {
      const wr = createPlayer('1', 'WR', 'WR', 80);
      const cb = createPlayer('2', 'CB', 'CB', 81);

      const analysis = service.analyzeMatchup(wr, cb);

      expect(analysis.matchup.advantage).toBe('even');
      expect(analysis.keyFactors).toContain('Evenly matched players');
    });
  });

  describe('calculateBatchMatchups', () => {
    it('calculates multiple matchups at once', () => {
      const matchups = [
        {
          offense: createPlayer('1', 'WR1', 'WR', 90),
          defense: createPlayer('2', 'CB1', 'CB', 85),
        },
        {
          offense: createPlayer('3', 'WR2', 'WR', 75),
          defense: createPlayer('4', 'CB2', 'CB', 82),
        },
        {
          offense: createPlayer('5', 'TE', 'TE', 88),
          defense: createPlayer('6', 'LB', 'MLB', 80),
        },
      ];

      const results = service.calculateBatchMatchups(matchups);

      expect(results).toHaveLength(3);
      expect(results[0]!.advantage).toBe('offense');
      expect(results[1]!.advantage).toBe('defense');
      expect(results[2]!.advantage).toBe('offense');
    });

    it('handles empty array', () => {
      const results = service.calculateBatchMatchups([]);

      expect(results).toHaveLength(0);
    });
  });

  describe('findBestDefensiveTarget', () => {
    it('finds weakest defender for offensive player', () => {
      const wr = createPlayer('1', 'Elite WR', 'WR', 92);
      const defenders = [
        createPlayer('2', 'CB1', 'CB', 85),
        createPlayer('3', 'CB2', 'CB', 72),
        createPlayer('4', 'CB3', 'CB', 78),
      ];

      const best = service.findBestDefensiveTarget(wr, defenders);

      expect(best).not.toBeNull();
      expect(best?.defensivePlayer.id).toBe('3');
      expect(best?.defensivePlayer.overallRating).toBe(72);
    });

    it('returns null for empty defenders array', () => {
      const wr = createPlayer('1', 'WR', 'WR', 85);

      const best = service.findBestDefensiveTarget(wr, []);

      expect(best).toBeNull();
    });
  });

  describe('findWorstDefensiveMatchup', () => {
    it('finds strongest defender for offensive player', () => {
      const wr = createPlayer('1', 'WR', 'WR', 78);
      const defenders = [
        createPlayer('2', 'CB1', 'CB', 85),
        createPlayer('3', 'CB2', 'CB', 92),
        createPlayer('4', 'CB3', 'CB', 76),
      ];

      const worst = service.findWorstDefensiveMatchup(wr, defenders);

      expect(worst).not.toBeNull();
      expect(worst?.defensivePlayer.id).toBe('3');
      expect(worst?.defensivePlayer.overallRating).toBe(92);
    });

    it('returns null for empty defenders array', () => {
      const wr = createPlayer('1', 'WR', 'WR', 85);

      const worst = service.findWorstDefensiveMatchup(wr, []);

      expect(worst).toBeNull();
    });
  });

  describe('determineMatchupType', () => {
    it('identifies QB vs DL matchup', () => {
      const type = service.determineMatchupType('QB', 'DE');

      expect(type).toBe('QB_vs_DL');
    });

    it('identifies WR vs DB matchup', () => {
      const type = service.determineMatchupType('WR', 'CB');

      expect(type).toBe('WR_vs_DB');
    });

    it('identifies RB vs LB matchup', () => {
      const type = service.determineMatchupType('RB', 'MLB');

      expect(type).toBe('RB_vs_LB');
    });

    it('identifies TE vs LB matchup', () => {
      const type = service.determineMatchupType('TE', 'OLB');

      expect(type).toBe('TE_vs_LB');
    });

    it('returns null for invalid matchup', () => {
      const type = service.determineMatchupType('QB', 'WR');

      expect(type).toBeNull();
    });

    it('handles all defensive line positions', () => {
      expect(service.determineMatchupType('QB', 'DE')).toBe('QB_vs_DL');
      expect(service.determineMatchupType('QB', 'DT')).toBe('QB_vs_DL');
      expect(service.determineMatchupType('QB', 'NT')).toBe('QB_vs_DL');
    });

    it('handles all linebacker positions', () => {
      expect(service.determineMatchupType('RB', 'OLB')).toBe('RB_vs_LB');
      expect(service.determineMatchupType('RB', 'ILB')).toBe('RB_vs_LB');
      expect(service.determineMatchupType('RB', 'MLB')).toBe('RB_vs_LB');
    });

    it('handles all defensive back positions', () => {
      expect(service.determineMatchupType('WR', 'CB')).toBe('WR_vs_DB');
      expect(service.determineMatchupType('WR', 'FS')).toBe('WR_vs_DB');
      expect(service.determineMatchupType('WR', 'SS')).toBe('WR_vs_DB');
    });
  });

  describe('singleton instance', () => {
    it('exports a default singleton instance', () => {
      expect(playerMatchupService).toBeInstanceOf(PlayerMatchupService);

      const wr = createPlayer('1', 'WR', 'WR', 85);
      const cb = createPlayer('2', 'CB', 'CB', 80);

      const result = playerMatchupService.calculateMatchup(wr, cb);

      expect(result).toHaveProperty('advantage');
      expect(result).toHaveProperty('predictedWinProbability');
    });
  });
});
