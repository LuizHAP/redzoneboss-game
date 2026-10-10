import { describe, expect, it } from 'vitest';

import { getSiteCopy } from './getSiteCopy';

describe('site copy', () => {
  const pt = getSiteCopy('pt-BR');
  const en = getSiteCopy('en-US');

  it('has the same texts in both languages', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(pt).sort());

    for (const copy of [pt, en]) {
      for (const [key, value] of Object.entries(copy)) {
        expect(value, key).not.toHaveLength(0);
      }
    }
  });

  it('has the four features and the five questions of the design', () => {
    for (const copy of [pt, en]) {
      expect(copy.features).toHaveLength(4);
      expect(copy.faq).toHaveLength(5);
    }
    expect(pt.features[0]?.title).toBe('Play calling em tempo real');
    expect(en.faq[4]?.question).toBe('Which languages?');
  });

  it('says the design headline and call to action in each language', () => {
    expect([pt.h1a, pt.h1b, pt.navCta]).toEqual([
      'Chame as jogadas.',
      'Comande a franquia.',
      'RECEBER NOVIDADES',
    ]);
    expect([en.h1a, en.h1b, en.navCta]).toEqual([
      'Call the plays.',
      'Run the franchise.',
      'GET UPDATES',
    ]);
  });

  it('keeps the game button labels', () => {
    expect([pt.playGame, pt.continueGame]).toEqual(['Jogar', 'Continuar']);
    expect([en.playGame, en.continueGame]).toEqual(['Play', 'Continue']);
  });
});
