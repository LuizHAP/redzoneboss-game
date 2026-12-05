import { describe, expect, it } from 'vitest';

import { savedKickoffOf, savedPlaysOf } from './savedPlaysOf';

const teams = { homeTeamId: 'team-kc', awayTeamId: 'team-phi' };

const touchdown = {
  quarter: 1,
  time: '0:40',
  down: 1,
  distance: 1,
  yardLine: 99,
  offense: 'home' as const,
  playType: 'run',
  result: 'touchdown',
  yardsGained: 1,
  description: 'Runs it in',
  points: 6,
  scoringTeam: 'home' as const,
};

const extraPoint = {
  playType: 'extra_point',
  result: 'good',
  description: 'The kick is good',
  team: 'home' as const,
  points: 1,
  scoringTeam: 'home' as const,
  quarter: 1,
};

describe('savedPlaysOf', () => {
  it('maps a play to the team that had the ball', () => {
    const [saved] = savedPlaysOf(touchdown as never, [], teams);

    expect(saved).toEqual({
      quarter: 1,
      time: '0:40',
      down: 1,
      distance: 1,
      yardLine: 99,
      playType: 'run',
      result: 'touchdown',
      yardsGained: 1,
      description: 'Runs it in',
      teamId: 'team-kc',
      isScoring: true,
    });
  });

  it('maps each follow-up to the team that ran it, after the play', () => {
    const saved = savedPlaysOf(
      touchdown as never,
      [extraPoint, { ...extraPoint, playType: 'kickoff', team: 'away', points: 0 }] as never,
      teams
    );

    expect(saved.map((entry) => [entry.playType, entry.teamId, entry.isScoring])).toEqual([
      ['run', 'team-kc', true],
      ['extra_point', 'team-kc', true],
      ['kickoff', 'team-phi', false],
    ]);
    expect(saved[1]).toMatchObject({ quarter: 1, time: '0:40', description: 'The kick is good' });
  });

  it('maps the opening kickoff to the team that kicked', () => {
    const saved = savedKickoffOf(
      {
        kickDistance: 65,
        returnYards: 0,
        isTouchback: true,
        isReturnTouchdown: false,
        startingYardLine: 25,
        kickingTeam: 'away',
        receivingTeam: 'home',
        description: 'Touchback',
      } as never,
      teams
    );

    expect(saved).toMatchObject({
      quarter: 1,
      time: '15:00',
      playType: 'kickoff',
      result: 'touchback',
      yardsGained: 65,
      teamId: 'team-phi',
      isScoring: false,
    });
  });
});
