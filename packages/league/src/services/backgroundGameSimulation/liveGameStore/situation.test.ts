import { describe, expect, it } from 'vitest';

import type { BackgroundGameWorker } from '../types';
import { createWorker } from '../workerUtils';
import { applySituation, parseSituation, toSituation } from './situation';

function midGameWorker(): BackgroundGameWorker {
  const worker = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
  Object.assign(worker, {
    homeScore: 17,
    awayScore: 20,
    homeByQuarter: [7, 3, 7, 0, 0],
    awayByQuarter: [0, 10, 3, 7, 0],
    quarter: 5,
    timeRemaining: 412,
    clockRunning: true,
    down: 3,
    distance: 4,
    yardLine: 63,
    possession: 'away',
    homeTimeouts: 1,
    awayTimeouts: 2,
    secondHalfReceiver: 'home',
    isOvertime: true,
    overtimeNumber: 1,
    homeTeamHasPossessedInOT: true,
    awayTeamHasPossessedInOT: false,
    overtimeState: {
      period: 1,
      possession: 'away',
      homeHasPossessed: true,
      awayHasPossessed: false,
      homePossessionComplete: true,
      awayPossessionComplete: false,
      firstPossessionComplete: true,
      initialScore: { home: 17, away: 17 },
    },
    playCount: 141,
    isCompleted: false,
    lastPlayDescription: 'Reyes 9-yard run',
    lastScoringTeam: 'away',
    lastHighlight: { kind: 'field_goal', text: 'FG GOOD', team: 'away', quarter: 4, time: '0:02' },
    sharedModifiers: {
      weather: { type: 'rain', intensity: 'light', temperature: 9 },
      homeFieldAdvantage: 3,
      teamMorale: { home: 60, away: 55 },
      crowdNoise: 70,
    },
  });
  worker.homeStats.totalYards = 341;
  worker.awayStats.turnovers = 2;
  worker.playersWithStats = new Set(['qb-1', 'rb-2']);
  return worker;
}

describe('a saved situation', () => {
  it('brings back every field a game changes, through JSON', () => {
    const before = midGameWorker();
    const saved = JSON.parse(JSON.stringify(toSituation(before))) as unknown;

    const after = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
    applySituation(after, parseSituation(saved));

    const { rng: _a, lastUpdate: _b, playerNames: _c, playerOVRs: _d, ...expected } = before;
    const { rng: _e, lastUpdate: _f, playerNames: _g, playerOVRs: _h, ...actual } = after;
    expect(actual).toEqual(expected);
  });

  it('brings back the seed variation a game is played with, and writes none for variation 0', () => {
    const steered = midGameWorker();
    steered.seedVariation = 3;
    const saved = JSON.parse(JSON.stringify(toSituation(steered))) as unknown;

    const after = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
    applySituation(after, parseSituation(saved));

    expect(after.seedVariation).toBe(3);
    expect(toSituation(midGameWorker())).not.toHaveProperty('seedVariation');
    const plain = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
    plain.seedVariation = 0;
    expect(toSituation(plain)).not.toHaveProperty('seedVariation');
  });

  it('refuses a row that lacks a field', () => {
    const { playCount: _missing, ...partial } = toSituation(midGameWorker());

    expect(() => parseSituation(partial)).toThrow();
  });

  it('round-trips the injuries and reads a situation saved without any as having none', () => {
    const worker = midGameWorker();
    worker.injuries = [
      {
        playerId: 'p1',
        playerName: 'A Player',
        teamId: 'home-team',
        position: 'WR',
        name: 'knee',
        weeks: null,
        starter: true,
        playCount: 12,
      },
    ];
    const saved = JSON.parse(JSON.stringify(toSituation(worker)));

    const after = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
    applySituation(after, parseSituation(saved));

    expect(after.injuries).toEqual(worker.injuries);
    expect(toSituation(midGameWorker())).not.toHaveProperty('injuries');
    const oldRelease = parseSituation(JSON.parse(JSON.stringify(toSituation(midGameWorker()))));
    expect(oldRelease.injuries).toBeUndefined();
  });
  it("round-trips the coach's levels and reads a situation saved without any as having none", () => {
    const worker = midGameWorker();
    worker.coachLevels = { home: 'aggressive' };
    const saved = JSON.parse(JSON.stringify(toSituation(worker)));

    const after = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
    applySituation(after, parseSituation(saved));

    expect(after.coachLevels).toEqual({ home: 'aggressive' });
    const oldRelease = parseSituation(JSON.parse(JSON.stringify(toSituation(midGameWorker()))));
    expect(oldRelease.coachLevels).toBeUndefined();
    const reloaded = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 7);
    applySituation(reloaded, oldRelease);
    expect(reloaded).not.toHaveProperty('coachLevels');
  });

  it('does not write an empty map of levels', () => {
    const worker = midGameWorker();
    worker.coachLevels = {};
    expect(toSituation(worker)).not.toHaveProperty('coachLevels');
  });

  it('clears the levels a reused worker still holds', () => {
    const reused = midGameWorker();
    reused.coachLevels = { away: 'conservative' };
    applySituation(
      reused,
      parseSituation(JSON.parse(JSON.stringify(toSituation(midGameWorker()))))
    );
    expect(reused).not.toHaveProperty('coachLevels');
  });

  it('refuses a level that is not one of the three', () => {
    const saved = { ...toSituation(midGameWorker()), coachLevels: { home: 'reckless' } };
    expect(() => parseSituation(saved)).toThrow();
  });
});
