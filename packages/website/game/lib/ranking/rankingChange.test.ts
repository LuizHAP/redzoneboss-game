import { describe, expect, it } from 'vitest';

import { rankingChange, rankingChangeSentence } from './rankingChange';

describe('the change of a ranking row', () => {
  it('shows places gained, lost, none and new', () => {
    expect(rankingChange(2)).toEqual({ label: '▲ 2', spoken: 'Up 2 places', tone: 'up' });
    expect(rankingChange(1).spoken).toBe('Up 1 place');
    expect(rankingChange(-3)).toEqual({ label: '▼ 3', spoken: 'Down 3 places', tone: 'down' });
    expect(rankingChange(0)).toEqual({ label: '–', spoken: 'No change', tone: 'flat' });
    expect(rankingChange('new')).toEqual({
      label: 'New',
      spoken: 'New on the board',
      tone: 'flat',
    });
  });

  it('writes the sentence of the viewer banner', () => {
    expect(rankingChangeSentence(2)).toBe('Up 2 places since last week.');
    expect(rankingChangeSentence(-1)).toBe('Down 1 place since last week.');
    expect(rankingChangeSentence(0)).toBe('No change since last week.');
    expect(rankingChangeSentence('new')).toBe('New on this board.');
  });
});
