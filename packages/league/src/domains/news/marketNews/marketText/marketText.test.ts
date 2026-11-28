import { describe, expect, it } from 'vitest';

import { fullName, moreYearsPhrase, nickname, playerList, yearsPhrase } from './marketText';
import { teamsForTest } from '../../../../testing/marketNewsForTest';

const a = { playerId: 'a', name: 'A', position: 'WR', overall: 84 };
const b = { playerId: 'b', name: 'B', position: 'CB', overall: 79 };
const c = { playerId: 'c', name: 'C', position: 'QB', overall: 90 };

describe('the market text helpers', () => {
  it('lists players with position and overall', () => {
    expect(playerList([a])).toBe('A (WR, 84)');
    expect(playerList([a, b])).toBe('A (WR, 84) and B (CB, 79)');
    expect(playerList([a, b, c])).toBe('A (WR, 84), B (CB, 79) and C (QB, 90)');
  });

  it('reads the years of a deal and of a renewal', () => {
    expect(yearsPhrase(1)).toBe('1 year');
    expect(yearsPhrase(3)).toBe('3 years');
    expect(moreYearsPhrase(1)).toBe('1 more year');
    expect(moreYearsPhrase(3)).toBe('3 more years');
  });

  it('takes the nickname and the full name from the team record', () => {
    const teams = teamsForTest(['gb']);
    expect(nickname(teams, 'gb')).toBe('Packers');
    expect(fullName(teams, 'gb')).toBe('Green Bay Packers');
    expect(nickname(teams, 'zz')).toBeNull();
    expect(fullName(teams, 'zz')).toBeNull();
  });
});
