import { describe, expect, it } from 'vitest';

import { eliminationLine } from './eliminationLine';
import { playoffStakes } from './playoffStakes';
import { seasonFinishLine } from './seasonFinishLine';

import { makeHubGame, makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

const { team, record } = makeHubSnapshot();

describe('off-week copy', () => {
  it('tells how the regular season ended', () => {
    expect(seasonFinishLine(team, record, 'NFC')).toBe(
      'Green Bay finished 3-3-0, 2nd in the NFC North.'
    );
    expect(seasonFinishLine(team, { ...record, divisionPosition: null }, 'NFC')).toBe(
      'Green Bay finished 3-3-0.'
    );
  });

  it('names the playoff loss that ended the season', () => {
    const loss = {
      ...makeHubGame(19, 'GB', 'NO', 'completed', [20, 24]),
      playoffRound: 'divisional' as const,
    };

    expect(eliminationLine(team, loss)).toBe(
      'Green Bay lost 20-24 to the Saints in the Divisional round.'
    );
    expect(eliminationLine(team, null)).toBe('Green Bay is out of the playoffs.');
  });

  it('says what each playoff game is worth', () => {
    expect(playoffStakes('wild_card')).toBe(
      'Win or go home · the winner plays in the Divisional round'
    );
    expect(playoffStakes('conference')).toBe('Win and you play the Super Bowl');
    expect(playoffStakes('super_bowl')).toBe('Win and you are the champion');
  });
});
