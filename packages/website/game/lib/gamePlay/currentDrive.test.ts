import type { SimulationEvent } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { currentDrive } from './currentDrive';

const snap = (
  offense: string,
  quarter: number,
  time: string,
  yardsGained: number,
  playType = 'run'
): SimulationEvent => ({
  timestamp: 0,
  gameId: 'g1',
  quarter,
  time: `Q${quarter} ${time} ${offense}`,
  eventType: 'play',
  description: '',
  details: {
    playType,
    result: 'rush',
    yardsGained,
    down: 1,
    distance: 10,
    yardLine: 30,
    offenseTeamId: offense,
  },
});
const followUp = (offense: string, playType: string, quarter = 4): SimulationEvent => ({
  timestamp: 0,
  gameId: 'g1',
  quarter,
  time: `Q${quarter} 2:41`,
  eventType: 'play',
  description: '',
  details: { playType, result: playType, points: 0, offenseTeamId: offense },
});

// The drive's numbers on the game state were reset on every play and read nowhere
describe('currentDrive', () => {
  it("counts the team with the ball's snaps since it got the ball, their yards and their time", () => {
    const log = [
      followUp('CHI', 'kickoff'),
      snap('ATL', 4, '2:35', 9, 'pass'),
      snap('ATL', 4, '2:09', 4),
      snap('ATL', 4, '1:52', -7, 'pass'),
    ];

    expect(currentDrive(log, 'ATL', { quarter: 4, secondsLeft: 107 })).toEqual({
      plays: 3,
      yards: 6,
      seconds: 48,
    });
  });

  it('starts over at nothing when the ball changes hands: a punt, a turnover, a score and its kickoff', () => {
    const punt = [snap('ATL', 2, '5:00', 3), snap('ATL', 2, '4:20', -40, 'punt')];
    expect(currentDrive(punt, 'CHI', { quarter: 2, secondsLeft: 250 })).toEqual({
      plays: 0,
      yards: 0,
      seconds: 0,
    });

    const score = [
      snap('ATL', 2, '1:00', 18),
      followUp('ATL', 'extra_point', 2),
      followUp('ATL', 'kickoff', 2),
    ];
    expect(currentDrive(score, 'CHI', { quarter: 2, secondsLeft: 55 }).plays).toBe(0);
  });

  it('leaves a punt and a field goal out of the plays and the yards', () => {
    const log = [
      snap('ATL', 1, '10:00', 5),
      snap('ATL', 1, '9:30', 4),
      snap('ATL', 1, '9:00', 0, 'field_goal'),
    ];

    expect(currentDrive(log, 'ATL', { quarter: 1, secondsLeft: 535 })).toMatchObject({
      plays: 2,
      yards: 9,
    });
  });

  it('runs its time across a quarter', () => {
    const log = [snap('ATL', 1, '0:40', 6), snap('ATL', 2, '15:00', 3)];

    expect(currentDrive(log, 'ATL', { quarter: 2, secondsLeft: 880 }).seconds).toBe(60);
  });

  it('is nothing before the first snap', () => {
    expect(currentDrive([], null, { quarter: 1, secondsLeft: 900 })).toEqual({
      plays: 0,
      yards: 0,
      seconds: 0,
    });
  });
});
