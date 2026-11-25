import { describe, expect, it } from 'vitest';

import { playerPageOriginOf } from './playerPageOrigin';

describe('playerPageOriginOf', () => {
  it('goes back to the leaders of the category the coach came from', () => {
    expect(playerPageOriginOf({ from: 'standings', category: 'rushingYards' })).toEqual({
      source: 'standings',
      backLink: {
        href: '/play/standings?tab=players&subTab=rushingYards',
        label: '← League leaders',
      },
    });
  });

  it.each([{}, { category: 'nope' }, { category: ['rushingYards', 'tackles'] }])(
    'goes back to the leaders tab when the category is not one of the tabs (%o)',
    (extra) => {
      expect(playerPageOriginOf({ from: 'standings', ...extra })).toEqual({
        source: 'standings',
        backLink: { href: '/play/standings?tab=players', label: '← League leaders' },
      });
    }
  );

  it('goes back to the news from a news story', () => {
    expect(playerPageOriginOf({ from: 'news', category: 'rushingYards' })).toEqual({
      source: 'news',
      backLink: { href: '/play/news', label: '← League news' },
    });
  });

  it.each([{}, { from: 'anything' }, { from: ['standings'] }])(
    'counts any other address as direct, back to the news (%o)',
    (query) => {
      expect(playerPageOriginOf(query)).toEqual({
        source: 'direct',
        backLink: { href: '/play/news', label: '← League news' },
      });
    }
  );
});
