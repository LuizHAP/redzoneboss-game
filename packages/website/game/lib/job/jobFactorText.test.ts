import { describe, expect, it } from 'vitest';

import { jobFactorText } from './jobFactorText';

import { makeJobFactor } from '@game/__tests__/mocks/jobStanding';

describe('the wording of a job factor', () => {
  it.each([
    [{ meter: 'fans', code: 'home_win', opponent: 'KC' }, 'Fans: won at home against KC'],
    [{ meter: 'owner', code: 'road_win', opponent: 'CHI' }, 'Owner: won at CHI'],
    [
      { meter: 'owner', code: 'upset_win', opponent: 'LAR' },
      'Owner: upset win over LAR, a team ranked above yours',
    ],
    [{ meter: 'lockerRoom', code: 'big_win', opponent: 'DET' }, 'Locker room: big win over DET'],
    [
      { meter: 'lockerRoom', code: 'close_win', opponent: 'HOU' },
      'Locker room: close win over HOU',
    ],
    [{ meter: 'fans', code: 'home_loss', opponent: 'MIN' }, 'Fans: lost at home to MIN'],
    [{ meter: 'owner', code: 'road_loss', opponent: 'LAR' }, 'Owner: lost at LAR'],
    [
      { meter: 'owner', code: 'upset_loss', opponent: 'NYJ' },
      'Owner: lost to NYJ, a team ranked below yours',
    ],
    [{ meter: 'lockerRoom', code: 'blowout_loss', opponent: 'SF' }, 'Locker room: blown out by SF'],
    [
      { meter: 'owner', code: 'ahead_of_goal', opponent: null },
      'Owner: ahead of what the goal asked',
    ],
    [{ meter: 'owner', code: 'behind_goal', opponent: null }, 'Owner: behind what the goal asked'],
  ] as const)('words %j', (factor, text) => {
    expect(jobFactorText(makeJobFactor(factor))).toBe(text);
  });

  it('words a streak by the side of its change', () => {
    expect(jobFactorText(makeJobFactor({ code: 'streak', delta: 3, opponent: null }))).toBe(
      'Fans: on a winning run'
    );
    expect(jobFactorText(makeJobFactor({ code: 'streak', delta: -3, opponent: null }))).toBe(
      'Fans: on a losing run'
    );
  });

  it('names the opponent generically when it is unknown', () => {
    expect(jobFactorText(makeJobFactor({ code: 'home_win', opponent: null }))).toBe(
      'Fans: won at home against the opponent'
    );
  });
});
