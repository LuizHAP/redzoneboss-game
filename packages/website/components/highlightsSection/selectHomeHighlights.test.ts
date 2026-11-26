import { describe, expect, it } from 'vitest';

import { selectHomeHighlights } from './selectHomeHighlights';

import type { ReleaseHighlights } from '@game/server/data/releases/types';

const release = (version: string, headlines: string[]): ReleaseHighlights => ({
  version,
  deployedAt: `2026-11-${version.slice(-1).padStart(2, '0')}T10:00:00Z`,
  highlights: headlines.map((headline) => ({ headline, sentence: `Frase de ${headline}.` })),
});
const headlines = (cards: { headline: string }[]) => cards.map(({ headline }) => headline);

describe('selectHomeHighlights', () => {
  it('flattens releases newest first, each in bullet order, carrying its release', () => {
    const cards = selectHomeHighlights([release('1.5.2', ['A', 'B']), release('1.5.1', ['C'])]);

    expect(cards).toEqual([
      {
        headline: 'A',
        sentence: 'Frase de A.',
        version: '1.5.2',
        deployedAt: '2026-11-02T10:00:00Z',
      },
      {
        headline: 'B',
        sentence: 'Frase de B.',
        version: '1.5.2',
        deployedAt: '2026-11-02T10:00:00Z',
      },
      {
        headline: 'C',
        sentence: 'Frase de C.',
        version: '1.5.1',
        deployedAt: '2026-11-01T10:00:00Z',
      },
    ]);
  });

  it('gives none for none', () => {
    expect(selectHomeHighlights([])).toEqual([]);
  });

  it('keeps the three from the newest releases when there are five', () => {
    const cards = selectHomeHighlights([
      release('1.5.5', ['A', 'B']),
      release('1.5.4', []),
      release('1.5.3', ['C', 'D']),
      release('1.5.2', ['E']),
    ]);

    expect(headlines(cards)).toEqual(['A', 'B', 'C']);
  });

  it('ignores a release older than the fifth, even when it holds the only highlight', () => {
    const releases = [
      release('1.6.5', []),
      release('1.6.4', []),
      release('1.6.3', []),
      release('1.6.2', []),
      release('1.6.1', []),
      release('1.6.0', ['Velho']),
    ];

    expect(selectHomeHighlights(releases)).toEqual([]);
  });

  it('counts releases with no highlights toward the five', () => {
    const releases = [
      release('1.6.5', []),
      release('1.6.4', []),
      release('1.6.3', []),
      release('1.6.2', []),
      release('1.6.1', ['Quinto']),
    ];

    expect(headlines(selectHomeHighlights(releases))).toEqual(['Quinto']);
  });

  it('shows a repeated headline once, from the newer release, and still fills three', () => {
    const cards = selectHomeHighlights([
      release('1.5.3', ['A']),
      release('1.5.2', ['A', 'B']),
      release('1.5.1', ['C', 'D']),
    ]);

    expect(headlines(cards)).toEqual(['A', 'B', 'C']);
    expect(cards[0]?.version).toBe('1.5.3');
  });

  it('judges a repeat on the trimmed headline only', () => {
    const cards = selectHomeHighlights([release('1.5.2', ['A ']), release('1.5.1', ['A', 'a'])]);

    expect(headlines(cards)).toEqual(['A ', 'a']);
  });

  it('gives fewer than three when there are fewer', () => {
    expect(selectHomeHighlights([release('1.5.1', ['A', 'B'])])).toHaveLength(2);
  });
});
