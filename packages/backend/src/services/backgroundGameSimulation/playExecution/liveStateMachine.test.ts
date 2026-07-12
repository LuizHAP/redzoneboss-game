import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { describe, it, expect } from 'vitest';

import type { BackgroundGameWorker } from '../types';
import { applySkillOutcome, advanceQuarterViaSharedClock } from './liveStateMachine';

/** Minimal worker with just the fields the state machine reads/writes. */
function makeWorker(overrides: Partial<BackgroundGameWorker> = {}): BackgroundGameWorker {
  return {
    gameId: 'g1',
    homeTeamId: 'HOME',
    awayTeamId: 'AWAY',
    possession: 'home',
    quarter: 1,
    down: 1,
    distance: 10,
    yardLine: 25,
    homeScore: 0,
    awayScore: 0,
    ...overrides,
  } as unknown as BackgroundGameWorker;
}

function outcome(over: Partial<PlayOutcome>): PlayOutcome {
  return {
    playType: 'run',
    result: 'rush',
    yardsGained: 0,
    isFirstDown: false,
    isTurnover: false,
    isScoring: false,
    description: 'x',
    timeElapsed: 25,
    ...over,
  } as PlayOutcome;
}

describe('applySkillOutcome (live state machine over shared GameState)', () => {
  it('advances to a fresh set of downs on a first down', () => {
    const w = makeWorker({ yardLine: 25, distance: 10, down: 1 });
    const t = applySkillOutcome(w, outcome({ yardsGained: 12, isFirstDown: true }));

    expect(t.kind).toBe('first_down');
    expect(w.yardLine).toBe(37);
    expect(w.down).toBe(1);
    expect(w.distance).toBe(10);
    expect(w.possession).toBe('home');
  });

  it('advances the down and shrinks the distance when short of the marker', () => {
    const w = makeWorker({ yardLine: 25, distance: 10, down: 1 });
    const t = applySkillOutcome(w, outcome({ yardsGained: 4 }));

    expect(t.kind).toBe('next_down');
    expect(w.yardLine).toBe(29);
    expect(w.down).toBe(2);
    expect(w.distance).toBe(6);
  });

  it('flips possession and field position on a turnover', () => {
    const w = makeWorker({ possession: 'home', yardLine: 40 });
    const t = applySkillOutcome(
      w,
      outcome({ yardsGained: 5, isTurnover: true, result: 'interception' })
    );

    expect(t.kind).toBe('turnover');
    expect(t.possessionChanged).toBe(true);
    expect(w.possession).toBe('away');
    // ball was at own 45 after the play; opponent takes over at own 55 (100-45)
    expect(w.yardLine).toBe(55);
    expect(w.down).toBe(1);
    expect(w.distance).toBe(10);
  });

  it('turns the ball over on downs on a failed 4th down', () => {
    const w = makeWorker({ possession: 'away', down: 4, distance: 10, yardLine: 50 });
    const t = applySkillOutcome(w, outcome({ yardsGained: 3 }));

    expect(t.kind).toBe('turnover');
    expect(t.possessionChanged).toBe(true);
    expect(w.possession).toBe('home');
    expect(w.yardLine).toBe(47); // 100 - (50 + 3)
  });

  it('scores 6 and keeps possession on a touchdown (PAT to follow)', () => {
    const w = makeWorker({ possession: 'home', yardLine: 95, homeScore: 7 });
    const t = applySkillOutcome(
      w,
      outcome({ yardsGained: 5, isScoring: true, scoringType: 'touchdown', result: 'touchdown' })
    );

    expect(t.kind).toBe('touchdown');
    expect(t.possessionChanged).toBe(false);
    expect(w.possession).toBe('home');
    expect(w.homeScore).toBe(13); // 7 + 6, extra point handled separately
    expect(w.awayScore).toBe(0);
  });

  it('reports a safety without mutating the worker (Facade free-kicks)', () => {
    const w = makeWorker({ possession: 'home', yardLine: 3, homeScore: 0, awayScore: 0 });
    const t = applySkillOutcome(w, outcome({ yardsGained: -5, result: 'sack' }));

    expect(t.kind).toBe('safety');
    // Untouched — the Facade owns safety scoring + the free kick.
    expect(w.yardLine).toBe(3);
    expect(w.possession).toBe('home');
    expect(w.homeScore).toBe(0);
    expect(w.awayScore).toBe(0);
  });

  it('treats a touchdown from deep in own territory as a score, not a safety', () => {
    // A 96-yard TD: newLOS would be >100 but scoringType wins.
    const w = makeWorker({ possession: 'away', yardLine: 4, awayScore: 0 });
    const t = applySkillOutcome(
      w,
      outcome({ yardsGained: 96, isScoring: true, scoringType: 'touchdown', result: 'touchdown' })
    );

    expect(t.kind).toBe('touchdown');
    expect(w.awayScore).toBe(6);
  });
});

describe('advanceQuarterViaSharedClock (NFL quarter cadence via shared GameState)', () => {
  it('continues the same drive across Q1 -> Q2 (no kickoff, no reset)', () => {
    const w = makeWorker({ quarter: 1, possession: 'away', down: 3, distance: 5, yardLine: 40 });
    const transition = advanceQuarterViaSharedClock(w);

    expect(transition).toBe('continue');
    expect(w.quarter).toBe(2);
    expect(w.timeRemaining).toBe(15 * 60);
    // Drive continues untouched.
    expect(w.possession).toBe('away');
    expect(w.down).toBe(3);
    expect(w.distance).toBe(5);
    expect(w.yardLine).toBe(40);
  });

  it('signals halftime at the end of Q2', () => {
    const w = makeWorker({ quarter: 2 });
    const transition = advanceQuarterViaSharedClock(w);

    expect(transition).toBe('halftime');
    expect(w.quarter).toBe(3);
    expect(w.timeRemaining).toBe(15 * 60);
  });

  it('continues the same drive across Q3 -> Q4', () => {
    const w = makeWorker({ quarter: 3, possession: 'home', down: 2, distance: 8, yardLine: 55 });
    const transition = advanceQuarterViaSharedClock(w);

    expect(transition).toBe('continue');
    expect(w.quarter).toBe(4);
    expect(w.possession).toBe('home');
    expect(w.down).toBe(2);
    expect(w.yardLine).toBe(55);
  });
});
