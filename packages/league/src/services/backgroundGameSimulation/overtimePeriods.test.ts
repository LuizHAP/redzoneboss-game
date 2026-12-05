import { createOvertimeState } from '@endzone/engine/overtime/overtime';
import { describe, expect, it } from 'vitest';

import {
  continueOvertime,
  endsGameOrPeriod,
  kicksOffAsPeriodEnds,
  overtimeDecided,
  overtimePeriod,
  playsAnotherOvertime,
  scoreEndsOvertime,
  trackOvertimePossession,
} from './overtimePeriods';
import type { BackgroundGameWorker } from './types';
import { createWorker } from './workerUtils';

const tied = {
  homeScore: 17,
  awayScore: 17,
  isOvertime: false,
  isPostseason: false,
  overtimeNumber: 0,
};

describe('playsAnotherOvertime', () => {
  it('sends a tied game to overtime, in any season', () => {
    expect(playsAnotherOvertime(tied)).toBe(true);
    expect(playsAnotherOvertime({ ...tied, isPostseason: true })).toBe(true);
  });

  it('ends a regular-season game still tied after its overtime', () => {
    expect(playsAnotherOvertime({ ...tied, isOvertime: true, overtimeNumber: 1 })).toBe(false);
  });

  it('keeps playing a tied playoff game, period after period', () => {
    for (const overtimeNumber of [1, 2, 10, 50]) {
      expect(
        playsAnotherOvertime({ ...tied, isOvertime: true, isPostseason: true, overtimeNumber })
      ).toBe(true);
    }
  });

  it('never extends a regular-season game with a leader', () => {
    expect(
      playsAnotherOvertime({ ...tied, homeScore: 20, isOvertime: true, overtimeNumber: 1 })
    ).toBe(false);
  });

  // A playoff game ended when its period ran out during the answer to an opening field goal.
  it('plays another playoff period while the trailing team is still owed its possession', () => {
    const playoff = { ...overtimeWorker(), timeRemaining: 0 };
    playoff.homeScore += 3;
    scoreEndsOvertime(playoff, 'field_goal', 'home');
    playoff.possession = 'away';
    trackOvertimePossession(playoff);

    expect(playsAnotherOvertime(playoff)).toBe(true);
  });
});

describe('a game with a shorter regulation', () => {
  const oneQuarter = { regulationQuarters: 1 };
  const running = { isCompleted: false, quarter: 1, timeRemaining: 0, ...tied };

  it('ends when its only quarter runs out', () => {
    expect(endsGameOrPeriod({ ...running, ...oneQuarter })).toBe(true);
    expect(endsGameOrPeriod({ ...running, ...oneQuarter, timeRemaining: 1 })).toBe(false);
  });

  it('keeps the fourth quarter as the end when nothing is set', () => {
    expect(endsGameOrPeriod(running)).toBe(false);
  });

  it('ends tied, with no overtime', () => {
    expect(playsAnotherOvertime({ ...tied, ...oneQuarter })).toBe(false);
    expect(playsAnotherOvertime(tied)).toBe(true);
  });
});

describe('overtime periods of a playoff game', () => {
  // A score as the 1st period ran out skipped its kickoff, and the scorer kept the ball.
  it('kick off after a score as an odd playoff period runs out, but not into a new half', () => {
    const playoff = { isOvertime: true, isPostseason: true };

    expect(kicksOffAsPeriodEnds({ ...playoff, overtimeNumber: 1 })).toBe(true);
    expect(kicksOffAsPeriodEnds({ ...playoff, overtimeNumber: 2 })).toBe(false);
    expect(kicksOffAsPeriodEnds({ ...playoff, isPostseason: false, overtimeNumber: 1 })).toBe(
      false
    );
    expect(kicksOffAsPeriodEnds({ ...playoff, isOvertime: false, overtimeNumber: 0 })).toBe(false);
  });

  it('last 15 minutes with three timeouts for every two periods, against 10 minutes and two', () => {
    expect(overtimePeriod({ isPostseason: false }, 1)).toEqual({ minutes: 10, timeouts: 2 });
    expect(overtimePeriod({ isPostseason: true }, 1)).toEqual({ minutes: 15, timeouts: 3 });
    expect(overtimePeriod({ isPostseason: true }, 2)).toEqual({ minutes: 15, timeouts: null });
    expect(overtimePeriod({ isPostseason: true }, 3)).toEqual({ minutes: 15, timeouts: 3 });
  });

  // A new period marked both possessions done, so the opening drive could win with a field goal.
  it('continue a later period where the last one stopped, keeping the ball, the timeouts left and the possession owed', () => {
    const worker = { ...overtimeWorker(), timeRemaining: 0, homeTimeouts: 1, awayTimeouts: 0 };

    continueOvertime(worker);

    expect(worker).toMatchObject({
      overtimeNumber: 2,
      quarter: 6,
      timeRemaining: 900,
      possession: 'home',
      homeTimeouts: 1,
      awayTimeouts: 0,
    });
    expect(worker.overtimeState).toMatchObject({
      period: 2,
      awayHasPossessed: false,
      firstPossessionComplete: false,
    });
    expect(scoreEndsOvertime(worker, 'field_goal', 'home')).toBe(false);
  });
});

describe('the answer to an opening field goal', () => {
  function afterOpeningFieldGoal() {
    const worker = overtimeWorker();
    worker.homeScore += 3;
    expect(scoreEndsOvertime(worker, 'field_goal', 'home')).toBe(false);
    worker.possession = 'away';
    trackOvertimePossession(worker);
    return worker;
  }

  // The game went on after the answering drive was punted away, and the next score won it.
  it('ends the game when the trailing team gives the ball back without points', () => {
    const worker = afterOpeningFieldGoal();
    worker.possession = 'home';
    trackOvertimePossession(worker);

    expect(overtimeDecided(worker)).toBe(true);
  });

  it('plays on in sudden death after a field goal that ties it, until the next score', () => {
    const worker = afterOpeningFieldGoal();
    worker.awayScore += 3;
    expect(scoreEndsOvertime(worker, 'field_goal', 'away')).toBe(false);
    worker.possession = 'home';
    trackOvertimePossession(worker);
    expect(overtimeDecided(worker)).toBe(false);

    worker.awayScore += 2;
    expect(scoreEndsOvertime(worker, 'safety', 'away')).toBe(true);
    expect(worker.overtimeState?.winner).toBe('away');
  });
});

describe('the end of a play in overtime', () => {
  // An opening-drive touchdown on a period's last snap completed the game, and then a new
  // period started on it.
  it('starts no new period on a game the play already completed', () => {
    const worker = { ...overtimeWorker(), isPostseason: false, timeRemaining: 0, homeScore: 26 };
    expect(scoreEndsOvertime(worker, 'touchdown', 'home')).toBe(true);
    worker.isCompleted = true;

    expect(endsGameOrPeriod(worker)).toBe(false);
  });

  // Playoff games ended on the opening touchdown, where the other team is owed its possession.
  it('gives the other playoff team its possession after an opening touchdown', () => {
    const worker = { ...overtimeWorker(), homeScore: 26 };

    expect(scoreEndsOvertime(worker, 'touchdown', 'home')).toBe(false);
    worker.possession = 'away';
    trackOvertimePossession(worker);
    worker.possession = 'home';
    trackOvertimePossession(worker);
    expect(overtimeDecided(worker)).toBe(true);
  });

  // A pick-six on the opening playoff drive let the game go on, and the opening team got the
  // ball back.
  it('ends a playoff game on a defensive touchdown against the opening drive', () => {
    const worker = { ...overtimeWorker(), possession: 'away' as const, awayScore: 27 };

    expect(scoreEndsOvertime(worker, 'touchdown', 'away')).toBe(true);
    expect(worker.overtimeState?.winner).toBe('away');
  });

  // An answering touchdown 6 points into a 7-point deficit ended the game before its try.
  it('waits for the try after an answering touchdown that leaves its team a point behind', () => {
    const worker = { ...overtimeWorker(), homeScore: 27 };
    scoreEndsOvertime(worker, 'touchdown', 'home');
    worker.possession = 'away';
    trackOvertimePossession(worker);

    worker.awayScore += 6;
    expect(scoreEndsOvertime(worker, 'touchdown', 'away')).toBe(false);
    worker.awayScore += 2;
    expect(overtimeDecided(worker)).toBe(true);
    expect(worker.awayScore).toBeGreaterThan(worker.homeScore);
  });

  it('ends the game on a safety against the opening drive', () => {
    const worker = { ...overtimeWorker(), awayScore: 22 };

    expect(scoreEndsOvertime(worker, 'safety', 'away')).toBe(true);
    expect(worker.overtimeState?.winner).toBe('away');
  });
});

// A playoff game in its first overtime period, the home team on its opening drive.
function overtimeWorker(): BackgroundGameWorker {
  return {
    ...createWorker('g', 'home', 'away', 's', 19, true),
    isOvertime: true,
    isPostseason: true,
    overtimeNumber: 1,
    quarter: 5,
    homeScore: 20,
    awayScore: 20,
    possession: 'home',
    overtimeState: createOvertimeState(20, 20, 'home', 'receive', {
      isPostseason: true,
      maxPeriods: 100,
    }),
  };
}
