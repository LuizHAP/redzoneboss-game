import type { NewPlay } from '@endzone/database/schema/schema';
import { describe, expect, it } from 'vitest';

import { scoringPlayOf } from './scoringPlay';

const play = (over: Partial<NewPlay>): NewPlay => ({
  id: 'p1',
  gameId: 'g1',
  quarter: 1,
  time: '10:00',
  down: 1,
  distance: 10,
  yardLine: 25,
  playType: 'run',
  result: 'rush',
  yardsGained: 3,
  description: 'A play',
  teamId: 'team-gb',
  isScoring: true,
  ...over,
});

describe('who scored a play, and how', () => {
  it('gives an offensive touchdown, a field goal and the tries to the team with the ball', () => {
    expect(scoringPlayOf(play({ result: 'touchdown' }))).toEqual({
      kind: 'touchdown',
      points: 6,
      byDefense: false,
    });
    expect(scoringPlayOf(play({ playType: 'field_goal', result: 'field_goal' }))).toMatchObject({
      points: 3,
      byDefense: false,
    });
    expect(scoringPlayOf(play({ playType: 'extra_point' }))).toMatchObject({
      kind: 'extra_point',
      points: 1,
    });
    expect(scoringPlayOf(play({ playType: 'two_point_conversion' }))).toMatchObject({
      kind: 'two_point',
      points: 2,
    });
  });

  it('gives a return touchdown to the team that did not have the ball', () => {
    for (const returned of [
      play({ playType: 'kickoff', result: 'touchdown' }),
      play({ playType: 'punt', result: 'touchdown' }),
      play({ playType: 'pass', result: 'interception' }),
      play({ playType: 'run', result: 'fumble' }),
    ]) {
      expect(scoringPlayOf(returned)).toEqual({ kind: 'touchdown', points: 6, byDefense: true });
    }
  });

  // The engine saves a safety as the snap it was (a rush, a sack) and marks it in the description.
  it('reads a safety from its description, 2 points to the defense', () => {
    expect(
      scoringPlayOf(play({ result: 'sack', description: 'Love sacked for -8 yards, SAFETY!' }))
    ).toEqual({ kind: 'safety', points: 2, byDefense: true });
  });

  it('is nothing for a play that scored nothing', () => {
    expect(scoringPlayOf(play({ isScoring: false }))).toBeNull();
  });
});
