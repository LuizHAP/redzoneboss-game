import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { chooseBackgroundPlay } from '@endzone/league/services/backgroundGameSimulation/chooseBackgroundPlay';
import type { BackgroundGameWorker } from '@endzone/league/services/backgroundGameSimulation/types';
import { createWorker } from '@endzone/league/services/backgroundGameSimulation/workerUtils';
import { rosterFixture } from '@endzone/league/services/teamAggressiveness/rosterFixture';
import { describe, expect, it } from 'vitest';

const SAMPLE = 1500;
const PASSES = ['pass', 'screen', 'play_action'];
const RUNS = ['run', 'draw', 'qb_sneak'];
const SHARE_MARGIN = 0.04;

interface Spot {
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number;
  down: number;
  distance: number;
  yardLine: number;
}

const firstAndTen = { down: 1, distance: 10, yardLine: 40 };
const fourthAndFour = { down: 4, distance: 4, yardLine: 55 };
const late = { quarter: 4, timeRemaining: 240 };
const trailing: Spot = { homeScore: 10, awayScore: 20, ...late, ...firstAndTen };
const leading: Spot = { homeScore: 20, awayScore: 10, ...late, ...firstAndTen };
const tied: Spot = { homeScore: 15, awayScore: 15, ...late, ...firstAndTen };
const earlyFourth = { quarter: 4, timeRemaining: 600 };
const trailingEarlyFourth: Spot = { homeScore: 10, awayScore: 20, ...earlyFourth, ...firstAndTen };
const tiedEarlyFourth: Spot = { homeScore: 15, awayScore: 15, ...earlyFourth, ...firstAndTen };

function place(worker: BackgroundGameWorker, spot: Spot, seed: number): void {
  Object.assign(worker, spot, {
    possession: 'home',
    clockRunning: true,
    homeTimeouts: 3,
    awayTimeouts: 3,
  });
  worker.rng = new RandomGenerator(seed);
}

function callWorker(): BackgroundGameWorker {
  const worker = createWorker('bands', 'home', 'away', 'season', 1);
  worker.sharedHomeRoster = rosterFixture();
  worker.sharedAwayRoster = rosterFixture();
  return worker;
}

function shares(worker: BackgroundGameWorker, spot: Spot) {
  const types: string[] = [];
  for (let seed = 1; seed <= SAMPLE; seed++) {
    place(worker, spot, seed);
    types.push(chooseBackgroundPlay(worker).type);
  }
  const share = (group: string[]) => types.filter((type) => group.includes(type)).length / SAMPLE;
  return {
    pass: share(PASSES),
    run: share(RUNS),
    punt: share(['punt']),
    goForIt: 1 - share(['punt', 'field_goal']),
  };
}

describe('a team at the level its score and clock set', () => {
  it('trailing by 10 with 4:00 left passes more, goes for it more and punts less than tied', () => {
    const worker = callWorker();
    const behind = shares(worker, trailing);
    const level = shares(worker, tied);
    const behindOnFourth = shares(worker, { ...trailing, ...fourthAndFour });
    const levelOnFourth = shares(worker, { ...tied, ...fourthAndFour });

    expect(behind.pass).toBeGreaterThan(level.pass + SHARE_MARGIN);
    expect(behindOnFourth.goForIt).toBeGreaterThan(levelOnFourth.goForIt + SHARE_MARGIN);
    expect(behindOnFourth.punt).toBeLessThan(levelOnFourth.punt - SHARE_MARGIN);
  });

  it('trailing by 10 with 10:00 left in the 4th passes more, goes for it more and punts less than tied', () => {
    const worker = callWorker();
    const behind = shares(worker, trailingEarlyFourth);
    const level = shares(worker, tiedEarlyFourth);
    const behindOnFourth = shares(worker, { ...trailingEarlyFourth, ...fourthAndFour });
    const levelOnFourth = shares(worker, { ...tiedEarlyFourth, ...fourthAndFour });

    expect(behind.pass).toBeGreaterThan(level.pass + SHARE_MARGIN);
    expect(behindOnFourth.goForIt).toBeGreaterThan(levelOnFourth.goForIt + SHARE_MARGIN);
    expect(behindOnFourth.punt).toBeLessThan(levelOnFourth.punt - SHARE_MARGIN);
  });

  it('leading by 10 with 4:00 left runs more than tied', () => {
    const worker = callWorker();

    expect(shares(worker, leading).run).toBeGreaterThan(shares(worker, tied).run + SHARE_MARGIN);
  });

  it('a pass-strong team tied early passes more than a run-strong one', () => {
    const early: Spot = {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 800,
      ...firstAndTen,
    };
    const passStrong = callWorker();
    passStrong.sharedHomeRoster = rosterFixture({ qb: 90, wr: 88, rb: 60, line: 60 });
    const runStrong = callWorker();
    runStrong.sharedHomeRoster = rosterFixture({ qb: 60, wr: 60, rb: 90, line: 88 });

    expect(shares(passStrong, early).pass).toBeGreaterThan(
      shares(runStrong, early).pass + SHARE_MARGIN
    );
  });
});
