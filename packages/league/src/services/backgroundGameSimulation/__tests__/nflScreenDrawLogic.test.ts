/**
 * NFL Screen / Draw / Play-Action / QB Sneak Logic Tests
 *
 * Covers executeNFLScreenPass, executeNFLDrawPlay, executeNFLPlayAction, executeNFLQBSneak
 * (packages/backend/src/services/backgroundGameSimulation/playExecution/nflScreenDrawLogic.ts)
 * plus dispatch from nflPlayLogic.executeNFLPlay for the 'screen' | 'draw' | 'play_action' |
 * 'qb_sneak' play types (Plan 03-17, REQ-008).
 *
 * Randomness: this module (like nflPassLogic/nflRunLogic) reads Math.random() directly rather
 * than worker.rng — there is no RNG-injection seam. To assert specific branches (turnover,
 * touchdown) deterministically, tests spy on Math.random() the same way vitest's built-in
 * mocking supports for any global — no implementation changes required.
 */

import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';

import { executeNFLPlay } from '../playExecution/nflPlayLogic';
import {
  executeNFLScreenPass,
  executeNFLDrawPlay,
  executeNFLPlayAction,
  executeNFLQBSneak,
} from '../playExecution/nflScreenDrawLogic';
import type { BackgroundGameWorker } from '../types';

type Worker = BackgroundGameWorker & {
  homeQB?: string;
  awayQB?: string;
  homeWRs?: string[];
  awayWRs?: string[];
  homeRBs?: string[];
  awayRBs?: string[];
  playerNames?: Map<string, string>;
};

const createMockWorker = (overrides: Partial<Worker> = {}): Worker => ({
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
  // Single-element rosters so selectPlayerByOVR short-circuits without consuming
  // Math.random(), keeping the mocked random sequence deterministic in branch tests.
  homeRBs: ['rb1'],
  awayRBs: ['rb2'],
  homeWRs: ['wr1'],
  awayWRs: ['wr2'],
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
    ['wr1', 'Justin Jefferson'],
    ['rb1', 'Derrick Henry'],
  ]),
  playerOVRs: new Map(),
  isOvertime: false,
  isPostseason: false,
  overtimeNumber: 0,
  homeTeamHasPossessedInOT: false,
  awayTeamHasPossessedInOT: false,
  ...overrides,
});

/** Mock Math.random(): first call returns `roll`, every subsequent call returns `rest`. */
function mockRoll(roll: number, rest = 0.5) {
  return vi.spyOn(Math, 'random').mockReturnValueOnce(roll).mockReturnValue(rest);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('nflScreenDrawLogic', () => {
  describe('executeNFLScreenPass', () => {
    it('produces a PlayResult with all required fields explicitly set', () => {
      const worker = createMockWorker();
      const result = executeNFLScreenPass(worker, worker.playerOVRs);

      expect(typeof result.yards).toBe('number');
      expect(typeof result.description).toBe('string');
      expect(result.description.length).toBeGreaterThan(0);
      expect(typeof result.result).toBe('string');
      expect(typeof result.points).toBe('number');
      expect(typeof result.timeElapsed).toBe('number');
      expect(result.timeElapsed).toBeGreaterThan(0);
    });

    it('produces an interception (turnover) on a low roll, with zero points', () => {
      mockRoll(0.01); // roll < 0.02 => interception branch
      const worker = createMockWorker();
      const result = executeNFLScreenPass(worker, worker.playerOVRs);

      expect(result.result).toBe('interception');
      expect(result.points).toBe(0);
      expect(result.description).toContain('intercepts the screen pass');
    });

    it('produces an incomplete pass with description containing "Screen pass to"', () => {
      mockRoll(0.1); // 0.02 <= roll < 0.32 => incomplete
      const worker = createMockWorker();
      const result = executeNFLScreenPass(worker, worker.playerOVRs);

      expect(result.result).toBe('incomplete');
      expect(result.points).toBe(0);
      expect(result.description).toContain('Screen pass to');
      expect(result.description).toContain('incomplete');
    });

    it('produces a sack with negative yards', () => {
      mockRoll(0.33); // 0.32 <= roll < 0.34 => sack
      const worker = createMockWorker();
      const result = executeNFLScreenPass(worker, worker.playerOVRs);

      expect(result.result).toBe('sack');
      expect(result.yards).toBeLessThan(0);
      expect(result.description).toContain('SACKED');
    });

    it('produces a complete catch with description containing "Screen pass to"', () => {
      mockRoll(0.5, 0.5); // roll >= 0.34 => catch; yards = floor(0.5*8)+2 = 6
      const worker = createMockWorker({ yardLine: 25 });
      const result = executeNFLScreenPass(worker, worker.playerOVRs);

      expect(result.result).toBe('complete');
      expect(result.points).toBe(0);
      expect(result.yards).toBe(6);
      expect(result.description).toContain('Screen pass to');
      expect(result.description).toContain('for 6 yards');
    });

    it('scores a touchdown when the catch crosses the goal line', () => {
      mockRoll(0.5, 0.5); // catch branch
      const worker = createMockWorker({ yardLine: 99 }); // any catch yardage >= goal line
      const result = executeNFLScreenPass(worker, worker.playerOVRs);

      expect(result.result).toBe('touchdown');
      expect(result.points).toBe(6);
      expect(result.yards).toBe(1); // 100 - 99
      expect(result.description).toContain('TOUCHDOWN');
    });
  });

  describe('executeNFLDrawPlay', () => {
    it('produces a PlayResult with all required fields explicitly set', () => {
      const worker = createMockWorker();
      const result = executeNFLDrawPlay(worker, worker.playerOVRs);

      expect(typeof result.yards).toBe('number');
      expect(typeof result.description).toBe('string');
      expect(result.description.length).toBeGreaterThan(0);
      expect(typeof result.result).toBe('string');
      expect(typeof result.points).toBe('number');
      expect(typeof result.timeElapsed).toBe('number');
    });

    it('produces a fumble (turnover) on a very low roll, with zero points', () => {
      mockRoll(0.01); // roll < 0.015 => fumble
      const worker = createMockWorker();
      const result = executeNFLDrawPlay(worker, worker.playerOVRs);

      expect(result.result).toBe('fumble');
      expect(result.points).toBe(0);
      expect(result.description).toContain('recovers fumble');
    });

    it('produces a tackle-for-loss with description containing "on a draw play"', () => {
      mockRoll(0.05); // 0.015 <= roll < 0.095 => loss
      const worker = createMockWorker();
      const result = executeNFLDrawPlay(worker, worker.playerOVRs);

      expect(result.result).toBe('run');
      expect(result.yards).toBeLessThan(0);
      expect(result.description).toContain('on a draw play');
    });

    it('produces a normal run with description containing "on a draw play"', () => {
      mockRoll(0.5, 0.5); // normal-run bucket
      const worker = createMockWorker({ yardLine: 25 });
      const result = executeNFLDrawPlay(worker, worker.playerOVRs);

      expect(result.result).toBe('run');
      expect(result.points).toBe(0);
      expect(result.description).toContain('on a draw play');
    });

    it('scores a touchdown when the run crosses the goal line', () => {
      mockRoll(0.5, 0.5); // normal-run bucket
      const worker = createMockWorker({ yardLine: 99 });
      const result = executeNFLDrawPlay(worker, worker.playerOVRs);

      expect(result.result).toBe('touchdown');
      expect(result.points).toBe(6);
      expect(result.yards).toBe(1);
      expect(result.description).toContain('TOUCHDOWN');
      expect(result.description).toContain('draw play');
    });
  });

  describe('executeNFLPlayAction', () => {
    it('produces a PlayResult with all required fields explicitly set', () => {
      const worker = createMockWorker();
      const result = executeNFLPlayAction(worker, worker.playerOVRs);

      expect(typeof result.yards).toBe('number');
      expect(typeof result.description).toBe('string');
      expect(result.description.length).toBeGreaterThan(0);
      expect(typeof result.result).toBe('string');
      expect(typeof result.points).toBe('number');
      expect(typeof result.timeElapsed).toBe('number');
    });

    it('produces an interception (turnover) on a low roll, with zero points', () => {
      mockRoll(0.02); // roll < 0.025 => interception
      const worker = createMockWorker();
      const result = executeNFLPlayAction(worker, worker.playerOVRs);

      expect(result.result).toBe('interception');
      expect(result.points).toBe(0);
      expect(result.description).toContain('(play action)');
    });

    it('produces an incomplete pass with description containing "(play action)"', () => {
      mockRoll(0.1); // 0.025 <= roll < 0.385 => incomplete
      const worker = createMockWorker();
      const result = executeNFLPlayAction(worker, worker.playerOVRs);

      expect(result.result).toBe('incomplete');
      expect(result.description).toContain('(play action)');
    });

    it('produces a sack with negative yards', () => {
      mockRoll(0.4); // 0.385 <= roll < 0.415 => sack
      const worker = createMockWorker();
      const result = executeNFLPlayAction(worker, worker.playerOVRs);

      expect(result.result).toBe('sack');
      expect(result.yards).toBeLessThan(0);
      expect(result.description).toContain('SACKED');
    });

    it('produces a complete pass with description containing "(play action)"', () => {
      mockRoll(0.5, 0.5); // complete bucket
      const worker = createMockWorker({ yardLine: 25 });
      const result = executeNFLPlayAction(worker, worker.playerOVRs);

      expect(result.result).toBe('complete');
      expect(result.points).toBe(0);
      expect(result.description).toContain('(play action)');
    });

    it('scores a touchdown when the pass crosses the goal line', () => {
      mockRoll(0.5, 0.5); // complete bucket
      const worker = createMockWorker({ yardLine: 99 });
      const result = executeNFLPlayAction(worker, worker.playerOVRs);

      expect(result.result).toBe('touchdown');
      expect(result.points).toBe(6);
      expect(result.description).toContain('TOUCHDOWN');
      expect(result.description).toContain('(play action)');
    });
  });

  describe('executeNFLQBSneak', () => {
    it('produces a PlayResult with all required fields explicitly set', () => {
      const worker = createMockWorker();
      const result = executeNFLQBSneak(worker);

      expect(typeof result.yards).toBe('number');
      expect(typeof result.description).toBe('string');
      expect(result.description.length).toBeGreaterThan(0);
      expect(result.result).toBe('run');
      expect(typeof result.points).toBe('number');
      expect(typeof result.timeElapsed).toBe('number');
    });

    it('produces a short run (1-4 yards) with description containing "QB sneak"', () => {
      mockRoll(0.5, 0.5); // yards = floor(0.5*4)+1 = 3
      const worker = createMockWorker({ yardLine: 25 });
      const result = executeNFLQBSneak(worker);

      expect(result.result).toBe('run');
      expect(result.points).toBe(0);
      expect(result.yards).toBe(3);
      expect(result.yards).toBeGreaterThanOrEqual(1);
      expect(result.yards).toBeLessThanOrEqual(4);
      expect(result.description).toContain('QB sneak');
    });

    it('scores a touchdown when the sneak crosses the goal line', () => {
      mockRoll(0.5, 0.5);
      const worker = createMockWorker({ yardLine: 99 }); // 1-4 yard gain always clears 100
      const result = executeNFLQBSneak(worker);

      expect(result.result).toBe('touchdown');
      expect(result.points).toBe(6);
      expect(result.yards).toBe(1); // 100 - 99
      expect(result.description).toContain('QB sneak TOUCHDOWN');
    });
  });
});

describe('nflPlayLogic dispatch for new play types', () => {
  const baseWorker = createMockWorker();

  // These assertions key off wording that only the *main* branch of each play emits.
  // Left unseeded, Math.random() lands on a marker-less branch often enough to flake:
  // screen -> sack (0.32-0.34, "SACKED for N yards!", no "screen"), draw -> fumble
  // (<0.015, "team recovers fumble!", no "draw"), play_action -> sack (0.385-0.415,
  // no "(play action)"). 0.5 clears every early-return in all three.
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  it('routes "screen" to executeNFLScreenPass, not the default fallback', () => {
    const result = executeNFLPlay(baseWorker, 'screen', baseWorker.playerOVRs);
    // Default fallback description is "<TEAM> runs for <n> yards." with no screen wording.
    expect(result.description).toMatch(/screen/i);
  });

  it('routes "draw" to executeNFLDrawPlay, not the default fallback', () => {
    const result = executeNFLPlay(baseWorker, 'draw', baseWorker.playerOVRs);
    expect(result.description).toContain('on a draw play');
  });

  it('routes "play_action" to executeNFLPlayAction, not the default fallback', () => {
    const result = executeNFLPlay(baseWorker, 'play_action', baseWorker.playerOVRs);
    expect(result.description).toContain('(play action)');
  });

  it('routes "qb_sneak" to executeNFLQBSneak, not the default fallback', () => {
    const result = executeNFLPlay(baseWorker, 'qb_sneak', baseWorker.playerOVRs);
    expect(result.description).toContain('QB sneak');
  });

  it('does not produce the generic default-fallback description for any of the four new types', () => {
    // The default branch always emits exactly "<TEAM> runs for <n> yards." (no
    // screen/draw/play action/QB sneak wording). Assert none of the four match that
    // shape without the type-specific phrase, proving they didn't fall through to default.
    const defaultLike = /^(HOME|AWAY) runs for \d+ yards\.$/;
    for (const playType of ['screen', 'draw', 'play_action', 'qb_sneak'] as const) {
      const result = executeNFLPlay(baseWorker, playType, baseWorker.playerOVRs);
      expect(result.description).not.toMatch(defaultLike);
    }
  });
});
