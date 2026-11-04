import { describe, expect, it } from 'vitest';

import { mergeLiveStatus } from './mergeLiveStatus';
import type { BackgroundGame } from './types';

import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

const game: BackgroundGame = {
  id: 'g1',
  homeTeamId: 'h',
  awayTeamId: 'a',
  homeTeamName: 'Home',
  homeTeamAbbr: 'HOM',
  homeTeam: teamMarkForTest('HOM'),
  awayTeamName: 'Away',
  awayTeamAbbr: 'AWY',
  awayTeam: teamMarkForTest('AWY'),
  homeScore: 7,
  awayScore: 3,
  status: 'in_progress',
};

// The other games of the week sent their score and nothing about what had just happened in them.
describe('mergeLiveStatus', () => {
  it('takes the score, the clock and the latest highlight of a game of the week', () => {
    const highlight = { kind: 'interception' as const, label: 'PICK SIX', team: 'away' as const };
    const merged = mergeLiveStatus(game, {
      id: 'g1',
      homeScore: 7,
      awayScore: 10,
      status: 'in_progress',
      quarter: 3,
      timeRemaining: '4:12',
      lastScoringTeam: 'away',
      lastHighlight: { ...highlight, quarter: 3, time: '4:20' },
    });

    expect(merged).toMatchObject({
      awayScore: 10,
      quarter: 3,
      timeRemaining: 252,
      lastScoringTeam: 'away',
      lastHighlight: { label: 'PICK SIX', team: 'away', quarter: 3, time: '4:20' },
    });
  });
});
