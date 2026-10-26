import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, it, expect } from 'vitest';

import { createTeamStats, trackTeamStats } from '../teamStatsTracker';
import type { BackgroundGameWorker, PlayResult } from '../types';

function createMockWorker(): BackgroundGameWorker {
  return {
    gameId: 'game1',
    intervalId: null,
    rng: new RandomGenerator(1),
    homeTeamId: 'home1',
    awayTeamId: 'away1',
    seasonId: 'season1',
    week: 1,
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: 900,
    down: 1,
    distance: 10,
    yardLine: 20,
    possession: 'home',
    isCompleted: false,
    playCount: 0,
    lastUpdate: new Date(),
    homeStats: createTeamStats(),
    awayStats: createTeamStats(),
    playersWithStats: new Set(),
    playerNames: new Map(),
    playerOVRs: new Map(),
    isOvertime: false,
    isPostseason: false,
    overtimeNumber: 0,
    homeTeamHasPossessedInOT: false,
    awayTeamHasPossessedInOT: false,
  };
}

describe('teamStatsTracker', () => {
  describe('createTeamStats', () => {
    it('should create initial team stats with zeros', () => {
      const stats = createTeamStats();

      expect(stats).toEqual({
        totalYards: 0,
        passingYards: 0,
        rushingYards: 0,
        fieldGoalsMade: 0,
        fieldGoalsAttempted: 0,
        turnovers: 0,
        firstDowns: 0,
        thirdDownConversions: 0,
        thirdDownAttempts: 0,
        penalties: 0,
        penaltyYards: 0,
        timeOfPossessionSeconds: 0,
        possessions: 0,
      });
    });
  });

  describe('trackTeamStats', () => {
    it('should track run play yards', () => {
      const worker = createMockWorker();

      const playResult: PlayResult = {
        yards: 5,
        result: 'run',
        points: 0,
        description: 'Run for 5 yards',
        timeElapsed: 5,
      };

      trackTeamStats(worker, 'run', playResult);

      expect(worker.homeStats.totalYards).toBe(5);
      expect(worker.homeStats.rushingYards).toBe(5);
      expect(worker.homeStats.passingYards).toBe(0);
    });

    it('should track pass play yards', () => {
      const worker = createMockWorker();

      const playResult: PlayResult = {
        yards: 10,
        result: 'pass',
        points: 0,
        description: 'Pass for 10 yards',
        timeElapsed: 6,
      };

      trackTeamStats(worker, 'pass', playResult);

      expect(worker.homeStats.totalYards).toBe(10);
      expect(worker.homeStats.passingYards).toBe(10);
      expect(worker.homeStats.rushingYards).toBe(0);
    });

    it('should track first down', () => {
      const worker = createMockWorker();

      const playResult: PlayResult = {
        yards: 10,
        result: 'run',
        points: 0,
        description: 'Run for 10 yards',
        timeElapsed: 5,
      };

      trackTeamStats(worker, 'run', playResult);

      expect(worker.homeStats.firstDowns).toBe(1);
    });

    it('should track third down conversion', () => {
      const worker = createMockWorker();
      worker.down = 3;
      worker.distance = 7;

      const playResult: PlayResult = {
        yards: 7,
        result: 'pass',
        points: 0,
        description: 'Pass for 7 yards',
        timeElapsed: 5,
      };

      trackTeamStats(worker, 'pass', playResult);

      expect(worker.homeStats.thirdDownAttempts).toBe(1);
      expect(worker.homeStats.thirdDownConversions).toBe(1);
    });

    it('should track turnovers', () => {
      const worker = createMockWorker();

      const playResult: PlayResult = {
        yards: 0,
        result: 'interception',
        points: 0,
        description: 'Interception',
        timeElapsed: 3,
      };

      trackTeamStats(worker, 'pass', playResult);

      expect(worker.homeStats.turnovers).toBe(1);
    });

    it('should track time of possession', () => {
      const worker = createMockWorker();

      const playResult: PlayResult = {
        yards: 5,
        result: 'run',
        points: 0,
        description: 'Run for 5 yards',
        timeElapsed: 10,
      };

      trackTeamStats(worker, 'run', playResult);

      expect(worker.homeStats.timeOfPossessionSeconds).toBe(10);
    });

    it('should count screen and play_action yards as passing yards', () => {
      const worker = createMockWorker();

      const play = (yards: number): PlayResult => ({
        yards,
        result: 'complete',
        points: 0,
        description: 'completion',
        timeElapsed: 20,
      });

      trackTeamStats(worker, 'screen', play(8));
      trackTeamStats(worker, 'play_action', play(15));

      expect(worker.homeStats.passingYards).toBe(23);
      expect(worker.homeStats.totalYards).toBe(23);
      expect(worker.homeStats.rushingYards).toBe(0);
    });

    it('should count draw and qb_sneak yards as rushing yards', () => {
      const worker = createMockWorker();

      const play = (yards: number): PlayResult => ({
        yards,
        result: 'run',
        points: 0,
        description: 'run',
        timeElapsed: 20,
      });

      trackTeamStats(worker, 'draw', play(6));
      trackTeamStats(worker, 'qb_sneak', play(2));

      expect(worker.homeStats.rushingYards).toBe(8);
      expect(worker.homeStats.totalYards).toBe(8);
      expect(worker.homeStats.passingYards).toBe(0);
    });
  });
});
