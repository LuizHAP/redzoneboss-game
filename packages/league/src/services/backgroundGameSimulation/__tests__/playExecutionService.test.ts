/**
 * Tests for PlayExecutionService
 */

import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, it, expect, beforeEach } from 'vitest';

import type { IPlayerRepository } from '../../../repositories/player/iPlayerRepository';
import { PlayExecutionService } from '../playExecutionService';
import type { BackgroundGameWorker } from '../types';

const mockPlayerRepo = {} as unknown as IPlayerRepository;

const mockWorker: BackgroundGameWorker = {
  gameId: 'game-1',
  intervalId: null,
  rng: new RandomGenerator(1),
  homeTeamId: 'team-home',
  awayTeamId: 'team-away',
  seasonId: 'season-1',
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
  homeTeamAbbreviation: 'HOME',
  awayTeamAbbreviation: 'AWAY',
  homeQB: 'qb-home',
  awayQB: 'qb-away',
  homeRBs: ['rb-home'],
  awayRBs: ['rb-away'],
  homeWRs: ['wr-home'],
  awayWRs: ['wr-away'],
  playersWithStats: new Set<string>(),
  playerNames: new Map(),
  playerOVRs: new Map(),
  isOvertime: false,
  isPostseason: false,
  overtimeNumber: 0,
  homeTeamHasPossessedInOT: false,
  awayTeamHasPossessedInOT: false,
  homeStats: {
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
  },
  awayStats: {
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
  },
};

describe('PlayExecutionService', () => {
  let service: PlayExecutionService;

  beforeEach(() => {
    service = new PlayExecutionService(mockPlayerRepo);
  });

  describe('executePlay', () => {
    it('should return PlayResult with valid structure', () => {
      const result = service.executePlay(mockWorker, 'run');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('points');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('timeElapsed');
      expect(typeof result.yards).toBe('number');
      expect(typeof result.timeElapsed).toBe('number');
    });

    it('should handle different play types', () => {
      // Kickoffs are NOT routed through executePlay — they go through the shared
      // resolveKickoff via the Facade — so they are intentionally not covered here.
      const runResult = service.executePlay(mockWorker, 'run');
      const passResult = service.executePlay(mockWorker, 'pass');
      const puntResult = service.executePlay(mockWorker, 'punt');
      const fgResult = service.executePlay(mockWorker, 'field_goal');

      expect(['run', 'fumble', 'touchdown']).toContain(runResult.result);
      expect(['complete', 'incomplete', 'interception', 'sack', 'touchdown']).toContain(
        passResult.result
      );
      expect(puntResult.result).toBe('punt');
      expect(['field_goal', 'missed']).toContain(fgResult.result);
    });

    it('should produce touchdown with points', () => {
      const worker = { ...mockWorker, yardLine: 95 };
      const result = service.executePlay(worker, 'run');

      if (result.result === 'touchdown') {
        expect(result.points).toBe(6);
      }
    });
  });

  describe('calculatePlayResult', () => {
    it('should return quick simulation result', () => {
      const result = service.calculatePlayResult('run');

      expect(result.yards).toBeGreaterThan(0);
      expect(result.description).toContain('run');
    });
  });

  describe('getPlayDescription', () => {
    it('should return play description', () => {
      const playResult = {
        yards: 5,
        result: 'run',
        points: 0,
        description: 'Run for 5 yards',
        timeElapsed: 30,
      };

      const desc = service.getPlayDescription(playResult);
      expect(desc).toBe('Run for 5 yards');
    });
  });
});
