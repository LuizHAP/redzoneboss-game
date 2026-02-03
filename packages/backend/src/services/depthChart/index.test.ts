import { describe, it, expect, beforeEach } from 'vitest';

import type { DepthChartPlayer } from './types';

import {
  DepthChartService,
  createDepthChartService,
  depthChartService,
} from './index';

describe('DepthChartService', () => {
  let service: DepthChartService;

  const createPlayer = (
    id: string,
    name: string,
    position: string,
    ovr: number,
    depth: number = 1
  ): DepthChartPlayer => ({
    id,
    name,
    position,
    overallRating: ovr,
    depth,
    isStarter: depth === 1,
  });

  beforeEach(() => {
    service = createDepthChartService();
  });

  describe('sortByOVR', () => {
    it('sorts players by OVR in descending order', () => {
      const players = [
        createPlayer('1', 'WR1', 'WR', 75, 1),
        createPlayer('2', 'WR2', 'WR', 90, 2),
        createPlayer('3', 'WR3', 'WR', 82, 3),
      ];

      const sorted = service.sortByOVR(players);

      expect(sorted[0].id).toBe('2');
      expect(sorted[0].overallRating).toBe(90);
      expect(sorted[0].depth).toBe(1);
      expect(sorted[0].isStarter).toBe(true);

      expect(sorted[1].id).toBe('3');
      expect(sorted[2].id).toBe('1');
    });

    it('updates depth values correctly', () => {
      const players = [
        createPlayer('1', 'QB1', 'QB', 85),
        createPlayer('2', 'QB2', 'QB', 92),
        createPlayer('3', 'QB3', 'QB', 78),
      ];

      const sorted = service.sortByOVR(players);

      expect(sorted[0].depth).toBe(1);
      expect(sorted[1].depth).toBe(2);
      expect(sorted[2].depth).toBe(3);
    });

    it('marks only first player as starter', () => {
      const players = [
        createPlayer('1', 'RB1', 'RB', 80),
        createPlayer('2', 'RB2', 'RB', 85),
      ];

      const sorted = service.sortByOVR(players);

      expect(sorted[0].isStarter).toBe(true);
      expect(sorted[1].isStarter).toBe(false);
    });
  });

  describe('updateDepthChart', () => {
    it('generates updates when positions change', () => {
      const players = [
        createPlayer('1', 'WR1', 'WR', 75, 1),
        createPlayer('2', 'WR2', 'WR', 90, 2),
      ];

      const updates = service.updateDepthChart(players, 1);

      expect(updates.length).toBeGreaterThan(0);

      const player2Update = updates.find((u) => u.playerId === '2');
      expect(player2Update).toBeDefined();
      expect(player2Update?.newDepth).toBe(1);
      expect(player2Update?.isStarter).toBe(true);
    });

    it('handles multiple starters', () => {
      const players = [
        createPlayer('1', 'WR1', 'WR', 75, 1),
        createPlayer('2', 'WR2', 'WR', 90, 2),
        createPlayer('3', 'WR3', 'WR', 85, 3),
      ];

      const updates = service.updateDepthChart(players, 2);

      const newStarters = updates.filter((u) => u.isStarter);
      expect(newStarters.length).toBeLessThanOrEqual(2);
    });

    it('returns empty array when no changes needed', () => {
      const players = [
        createPlayer('1', 'QB', 'QB', 90, 1),
        createPlayer('2', 'QB', 'QB', 75, 2),
      ];

      const sorted = service.sortByOVR(players);
      const updates = service.updateDepthChart(sorted, 1);

      expect(updates.length).toBe(0);
    });
  });

  describe('getStarters', () => {
    it('returns top N players by OVR', () => {
      const players = [
        createPlayer('1', 'WR1', 'WR', 75),
        createPlayer('2', 'WR2', 'WR', 90),
        createPlayer('3', 'WR3', 'WR', 82),
        createPlayer('4', 'WR4', 'WR', 88),
      ];

      const starters = service.getStarters(players, 3);

      expect(starters).toHaveLength(3);
      expect(starters[0].overallRating).toBe(90);
      expect(starters[1].overallRating).toBe(88);
      expect(starters[2].overallRating).toBe(82);
    });

    it('handles single starter', () => {
      const players = [
        createPlayer('1', 'QB1', 'QB', 85),
        createPlayer('2', 'QB2', 'QB', 92),
      ];

      const starters = service.getStarters(players, 1);

      expect(starters).toHaveLength(1);
      expect(starters[0].id).toBe('2');
    });
  });

  describe('getBackups', () => {
    it('returns players after starter positions', () => {
      const players = [
        createPlayer('1', 'CB1', 'CB', 88),
        createPlayer('2', 'CB2', 'CB', 92),
        createPlayer('3', 'CB3', 'CB', 75),
        createPlayer('4', 'CB4', 'CB', 80),
      ];

      const backups = service.getBackups(players, 2);

      expect(backups).toHaveLength(2);
      expect(backups[0].overallRating).toBe(80);
      expect(backups[1].overallRating).toBe(75);
    });

    it('returns empty array when all are starters', () => {
      const players = [
        createPlayer('1', 'K', 'K', 85),
      ];

      const backups = service.getBackups(players, 1);

      expect(backups).toHaveLength(0);
    });
  });

  describe('analyzeDepthChart', () => {
    it('provides comprehensive depth analysis', () => {
      const players = [
        createPlayer('1', 'WR1', 'WR', 90),
        createPlayer('2', 'WR2', 'WR', 85),
        createPlayer('3', 'WR3', 'WR', 78),
        createPlayer('4', 'WR4', 'WR', 72),
      ];

      const analysis = service.analyzeDepthChart('WR', players, 2);

      expect(analysis.position).toBe('WR');
      expect(analysis.starters).toHaveLength(2);
      expect(analysis.backups).toHaveLength(2);
      expect(analysis.averageStarterOVR).toBeGreaterThan(
        analysis.averageBackupOVR
      );
      expect(analysis.depthQuality).toBeTruthy();
    });

    it('calculates elite depth quality correctly', () => {
      const players = [
        createPlayer('1', 'DE1', 'DE', 92),
        createPlayer('2', 'DE2', 'DE', 88),
        createPlayer('3', 'DE3', 'DE', 85),
      ];

      const analysis = service.analyzeDepthChart('DE', players, 2);

      expect(analysis.depthQuality).toBe('elite');
    });

    it('calculates poor depth quality correctly', () => {
      const players = [
        createPlayer('1', 'RB1', 'RB', 62),
        createPlayer('2', 'RB2', 'RB', 58),
      ];

      const analysis = service.analyzeDepthChart('RB', players, 1);

      expect(analysis.depthQuality).toBe('poor');
    });
  });

  describe('findBestAvailable', () => {
    it('returns highest OVR player', () => {
      const players = [
        createPlayer('1', 'LB1', 'MLB', 75),
        createPlayer('2', 'LB2', 'MLB', 88),
        createPlayer('3', 'LB3', 'MLB', 82),
      ];

      const best = service.findBestAvailable(players);

      expect(best).not.toBeNull();
      expect(best?.id).toBe('2');
      expect(best?.overallRating).toBe(88);
    });

    it('returns null for empty array', () => {
      const best = service.findBestAvailable([]);

      expect(best).toBeNull();
    });
  });

  describe('organizeByPosition', () => {
    it('groups players by position', () => {
      const players = [
        createPlayer('1', 'QB1', 'QB', 90),
        createPlayer('2', 'QB2', 'QB', 75),
        createPlayer('3', 'RB1', 'RB', 85),
        createPlayer('4', 'WR1', 'WR', 88),
      ];

      const organized = service.organizeByPosition(players);

      expect(organized.size).toBe(3);
      expect(organized.get('QB')?.players).toHaveLength(2);
      expect(organized.get('RB')?.players).toHaveLength(1);
      expect(organized.get('WR')?.players).toHaveLength(1);
    });

    it('sorts players within each position', () => {
      const players = [
        createPlayer('1', 'QB1', 'QB', 75),
        createPlayer('2', 'QB2', 'QB', 90),
        createPlayer('3', 'QB3', 'QB', 82),
      ];

      const organized = service.organizeByPosition(players);
      const qbs = organized.get('QB')?.players;

      expect(qbs![0].overallRating).toBe(90);
      expect(qbs![1].overallRating).toBe(82);
      expect(qbs![2].overallRating).toBe(75);
    });

    it('sets correct starter count per position', () => {
      const players = [
        createPlayer('1', 'WR1', 'WR', 85),
        createPlayer('2', 'QB1', 'QB', 90),
      ];

      const organized = service.organizeByPosition(players);

      expect(organized.get('WR')?.starterCount).toBe(3);
      expect(organized.get('QB')?.starterCount).toBe(1);
    });
  });

  describe('calculateTeamDepth', () => {
    it('calculates average OVR across all positions', () => {
      const players = [
        createPlayer('1', 'QB', 'QB', 90),
        createPlayer('2', 'RB', 'RB', 80),
        createPlayer('3', 'WR', 'WR', 85),
      ];

      const organized = service.organizeByPosition(players);
      const teamDepth = service.calculateTeamDepth(organized);

      expect(teamDepth).toBe((90 + 80 + 85) / 3);
    });

    it('returns 0 for empty depth chart', () => {
      const organized = new Map();
      const teamDepth = service.calculateTeamDepth(organized);

      expect(teamDepth).toBe(0);
    });
  });

  describe('singleton instance', () => {
    it('exports a default singleton instance', () => {
      expect(depthChartService).toBeInstanceOf(DepthChartService);

      const players = [
        createPlayer('1', 'TE1', 'TE', 85),
        createPlayer('2', 'TE2', 'TE', 78),
      ];

      const starters = depthChartService.getStarters(players, 1);

      expect(starters).toHaveLength(1);
      expect(starters[0].overallRating).toBe(85);
    });
  });
});
