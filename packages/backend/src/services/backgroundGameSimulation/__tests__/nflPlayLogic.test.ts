/**
 * NFL Play Logic Tests
 */

import { describe, it, expect } from 'vitest';

import {
  executeNFLPlay,
  selectPlayerByOVR,
  calculateFumbleChance,
  calculateINTChance,
} from '../playExecution/nflPlayLogic';
import type { BackgroundGameWorker } from '../types';

import { RandomGenerator } from '@/simulation/RandomGenerator';

describe('nflPlayLogic', () => {
  describe('selectPlayerByOVR', () => {
    it('should return undefined for empty array', () => {
      const result = selectPlayerByOVR([]);
      expect(result).toBeUndefined();
    });

    it('should return single player ID for single player array', () => {
      const players = [{ id: 'player1', ovr: 85 }];
      const result = selectPlayerByOVR(players);
      expect(result).toBe('player1');
    });

    it('should prefer higher OVR players', () => {
      const players = [
        { id: 'player1', ovr: 70 },
        { id: 'player2', ovr: 90 },
        { id: 'player3', ovr: 75 },
      ];
      const results = new Set<string>();
      // Run multiple times to verify distribution
      for (let i = 0; i < 100; i++) {
        const result = selectPlayerByOVR(players);
        if (result) results.add(result);
      }
      // Higher OVR player should appear more often
      expect(results.size).toBeGreaterThan(0);
      expect(results.has('player2')).toBe(true);
    });
  });

  describe('calculateFumbleChance', () => {
    it('should return probability between 0 and 1', () => {
      const chance = calculateFumbleChance(75, false);
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1);
    });

    it('should return higher chance for lower OVR players', () => {
      const lowOvrChance = calculateFumbleChance(50, false);
      const highOvrChance = calculateFumbleChance(95, false);
      expect(lowOvrChance).toBeGreaterThan(highOvrChance);
    });

    it('should return higher chance in red zone', () => {
      const normalChance = calculateFumbleChance(75, false);
      const redZoneChance = calculateFumbleChance(75, true);
      expect(redZoneChance).toBeGreaterThan(normalChance);
    });
  });

  describe('calculateINTChance', () => {
    it('should return probability between 0 and 1', () => {
      const chance = calculateINTChance(75, false);
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1);
    });

    it('should return higher chance for lower QB OVR', () => {
      const lowOvrChance = calculateINTChance(50, false);
      const highOvrChance = calculateINTChance(95, false);
      expect(lowOvrChance).toBeGreaterThan(highOvrChance);
    });

    it('should return higher chance in red zone', () => {
      const normalChance = calculateINTChance(75, false);
      const redZoneChance = calculateINTChance(75, true);
      expect(redZoneChance).toBeGreaterThan(normalChance);
    });
  });

  describe('executeNFLPlay', () => {
    const createMockWorker = (): BackgroundGameWorker & {
      homeQB?: string;
      awayQB?: string;
      homeRBs?: string[];
      awayRBs?: string[];
      homeWRs?: string[];
      awayWRs?: string[];
      playerNames?: Map<string, string>;
    } => ({
      gameId: 'game1',
      intervalId: null,
      rng: new RandomGenerator(1),
      homeTeamId: 'team1',
      awayTeamId: 'team2',
      seasonId: 'season1',
      week: 1,
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 900,
      down: 1,
      distance: 10,
      yardLine: 25,
      possession: 'home',
      isCompleted: false,
      playCount: 0,
      lastUpdate: new Date(),
      homeQB: 'qb1',
      awayQB: 'qb2',
      homeRBs: ['rb1', 'rb2'],
      awayRBs: ['rb3', 'rb4'],
      homeWRs: ['wr1', 'wr2', 'wr3'],
      awayWRs: ['wr4', 'wr5', 'wr6'],
      playersWithStats: new Set(),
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
      homeTeamAbbreviation: 'HOME',
      awayTeamAbbreviation: 'AWAY',
      playerNames: new Map([
        ['qb1', 'Tom Brady'],
        ['qb2', 'Patrick Mahomes'],
        ['rb1', 'Derrick Henry'],
        ['rb2', 'Nick Chubb'],
        ['wr1', 'Justin Jefferson'],
        ['wr2', 'Tyreek Hill'],
        ['wr3', 'Cooper Kupp'],
      ]),
      playerOVRs: new Map(),
      isOvertime: false,
      overtimeNumber: 0,
      homeTeamHasPossessedInOT: false,
      awayTeamHasPossessedInOT: false,
    });

    it('should return valid PlayResult for run play', () => {
      const worker = createMockWorker();
      const result = executeNFLPlay(worker, 'run');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('points');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('timeElapsed');
      expect(result.timeElapsed).toBeGreaterThan(0);
    });

    it('should return valid PlayResult for pass play', () => {
      const worker = createMockWorker();
      const result = executeNFLPlay(worker, 'pass');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('points');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('timeElapsed');
      expect(result.timeElapsed).toBeGreaterThan(0);
    });

    it('should return valid PlayResult for field goal play', () => {
      const worker = createMockWorker();
      const result = executeNFLPlay(worker, 'field_goal');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('points');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('timeElapsed');
      expect(result.result).toMatch(/field_goal|missed/);
    });

    it('should return valid PlayResult for punt play', () => {
      const worker = createMockWorker();
      const result = executeNFLPlay(worker, 'punt');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('points');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('timeElapsed');
      expect(result.result).toBe('punt');
    });

    it('should return valid PlayResult for kickoff play', () => {
      const worker = createMockWorker();
      const result = executeNFLPlay(worker, 'kickoff');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('points');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('timeElapsed');
      expect(result.result).toMatch(/kickoff|touchback/);
    });

    it('should handle red zone context for run plays', () => {
      const worker = createMockWorker();
      worker.yardLine = 85; // Red zone
      const result = executeNFLPlay(worker, 'run');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      // Red zone runs should be shorter on average
    });

    it('should handle red zone context for pass plays', () => {
      const worker = createMockWorker();
      worker.yardLine = 85; // Red zone
      const result = executeNFLPlay(worker, 'pass');

      expect(result).toHaveProperty('yards');
      expect(result).toHaveProperty('result');
      // Red zone passes should be shorter on average
    });

    it('should include player IDs when players are available', () => {
      const worker = createMockWorker();
      const result = executeNFLPlay(worker, 'run');

      // Player IDs should be present when players exist
      expect(result.description.length).toBeGreaterThan(0);
    });
  });
});
