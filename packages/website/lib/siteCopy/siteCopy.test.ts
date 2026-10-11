import { describe, expect, it } from 'vitest';

import { getSiteCopy } from './getSiteCopy';

describe('site copy', () => {
  const copy = getSiteCopy();

  it('has every text filled in', () => {
    for (const [key, value] of Object.entries(copy)) {
      expect(value, key).not.toHaveLength(0);
    }
  });

  it('has the four features and the five questions of the design', () => {
    expect(copy.features).toHaveLength(4);
    expect(copy.faq).toHaveLength(5);
    expect(copy.features[0]?.title).toBe('Play calling em tempo real');
    expect(copy.faq[4]?.question).toBe('O jogo vai estar em português?');
  });

  it('says the design headline and call to action', () => {
    expect([copy.h1a, copy.h1b, copy.navCta]).toEqual([
      'Chame as jogadas.',
      'Comande a franquia.',
      'RECEBER NOVIDADES',
    ]);
  });

  it('keeps the game button labels', () => {
    expect([copy.playGame, copy.continueGame]).toEqual(['Jogar', 'Continuar']);
  });
});
