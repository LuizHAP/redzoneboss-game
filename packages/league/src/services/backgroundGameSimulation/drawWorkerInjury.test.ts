import { createBenchRoster } from '@endzone/engine/__tests__/helpers/benchRoster';
import { applyInjury } from '@endzone/engine/injuries/applyInjury/applyInjury';
import { describe, expect, it } from 'vitest';

import { drawKickoffInjury, drawWorkerInjury, refreshSkillGroups } from './drawWorkerInjury';
import { skillGroupsOf } from './skillGroupsOf';
import type { BackgroundGameWorker } from './types';
import { createWorker } from './workerUtils';

function workerForTest(gameId = 'game-1', drawInjuries = true): BackgroundGameWorker {
  const worker = createWorker(gameId, 'a', 'b', 'season', 3);
  worker.possession = 'home';
  worker.sharedHomeRoster = createBenchRoster('a');
  worker.sharedAwayRoster = createBenchRoster('b');
  worker.drawInjuries = drawInjuries;
  return worker;
}

// The first play count at which a game draws an injury on a scrimmage play
function firstHurt(gameId: string, play: (worker: BackgroundGameWorker) => unknown) {
  for (let count = 0; count < 20000; count++) {
    const worker = workerForTest(gameId);
    worker.playCount = count;
    const injured = play(worker) as unknown[];
    if (injured.length > 0) return worker;
  }
  throw new Error('no injury drawn');
}

describe('drawWorkerInjury', () => {
  it('draws nothing when the game is not a career game', () => {
    for (let count = 0; count < 5000; count++) {
      const worker = workerForTest('game-1', false);
      worker.playCount = count;
      expect(drawWorkerInjury(worker, 'run')).toEqual([]);
    }
  });

  it('draws nothing on a play that is not a collision', () => {
    for (let count = 0; count < 5000; count++) {
      const worker = workerForTest();
      worker.playCount = count;
      expect(drawWorkerInjury(worker, 'kneel')).toEqual([]);
      expect(drawWorkerInjury(worker, 'field_goal')).toEqual([]);
    }
  });

  it('marks the hurt player, chooses the starters and the skill lists again', () => {
    const worker = firstHurt('game-2', (w) => {
      w.sharedHomeRoster!.starters.offense.qb = 'a-qb';
      return drawWorkerInjury(w, 'pass');
    });
    const [injury] = worker.injuries!;
    const side = injury!.teamId === 'a' ? worker.sharedHomeRoster! : worker.sharedAwayRoster!;
    const hurt = side.players.find((player) => player.id === injury!.playerId)!;

    expect(hurt.injury).toBeDefined();
    expect(Object.values(side.starters.offense)).not.toContain(hurt.id);
    expect(worker.rostersChanged).toBe(true);
    expect(injury!.playCount).toBe(worker.playCount);

    const healthy = side.players.filter((player) => player.injury === undefined);
    const groups = skillGroupsOf(healthy);
    const prefix = injury!.teamId === 'a' ? 'home' : 'away';
    expect(worker[`${prefix}QB` as 'homeQB']).toBe(groups.qb);
    expect(worker[`${prefix}RBs` as 'homeRBs']).toEqual(groups.rbs);
    expect(worker[`${prefix}WRs` as 'homeWRs']).toEqual(groups.wrs);
  });

  it('draws the same injury for the same game and play count, whatever the worker rng did', () => {
    const one = firstHurt('game-3', (w) => drawWorkerInjury(w, 'run'));
    const two = workerForTest('game-3');
    two.playCount = one.playCount;
    two.rng.next();
    two.rng.next();

    expect(drawWorkerInjury(two, 'run')).toEqual(one.injuries);
  });

  it('does not move the next number of the worker rng', () => {
    const worker = workerForTest('game-4');
    const control = workerForTest('game-4');
    for (let count = 0; count < 3000; count++) {
      worker.playCount = count;
      drawWorkerInjury(worker, 'run');
    }

    expect(worker.rng.next()).toBe(control.rng.next());
  });

  it('draws a kickoff return with the kickoff salt and a touchback with none', () => {
    const returned = firstHurt('game-5', (w) =>
      drawKickoffInjury(w, { isTouchback: false, returnYards: 22 })
    );

    expect(returned.injuries?.[0]?.afterKickoff).toBe(true);
    for (let count = 0; count < 5000; count++) {
      const worker = workerForTest('game-5');
      worker.playCount = count;
      expect(drawKickoffInjury(worker, { isTouchback: true, returnYards: 0 })).toEqual([]);
    }
    const scrimmage = workerForTest('game-5');
    scrimmage.playCount = returned.playCount;
    expect(drawWorkerInjury(scrimmage, 'run')).not.toEqual(returned.injuries);
  });

  it('keeps the kickoff lineup as the starters of a later injury', () => {
    const worker = workerForTest('game-6');
    for (let count = 0; count < 20000 && (worker.injuries?.length ?? 0) < 3; count++) {
      worker.playCount = count;
      drawWorkerInjury(worker, 'run');
    }

    const first = worker.injuries![0]!;
    expect(first.starter).toBe(true);
    expect(worker.startingIds).toContain(first.playerId);
    for (const injury of worker.injuries!) {
      expect(injury.starter).toBe(worker.startingIds!.includes(injury.playerId));
    }
  });
});

describe('refreshSkillGroups', () => {
  it('stops the only quarterback throwing once he is hurt, and keeps the lists filled', () => {
    const worker = workerForTest();
    const roster = worker.sharedHomeRoster!;
    roster.players = roster.players.filter((player) => player.id !== 'a-qb2');
    worker.homeQB = 'a-qb';

    applyInjury(roster, { playerId: 'a-qb', teamId: 'a', position: 'QB', name: 'knee', weeks: 4 });
    refreshSkillGroups(worker, 'home');

    expect(worker.homeQB).not.toBe('a-qb');
    expect(worker.homeQB).toBe(roster.starters.offense.qb);
    expect(worker.homeQB).not.toBe('');
  });

  it('keeps the back list filled when every back is hurt', () => {
    const worker = workerForTest();
    const roster = worker.sharedHomeRoster!;
    for (const player of roster.players.filter((p) => p.position === 'RB')) {
      applyInjury(roster, {
        playerId: player.id,
        teamId: 'a',
        position: player.position,
        name: 'ankle',
        weeks: 2,
      });
    }

    refreshSkillGroups(worker, 'home');

    expect(worker.homeRBs!.length).toBeGreaterThan(0);
  });
});
