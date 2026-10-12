import { describe, expect, it } from 'vitest';

import { getSiteCopy } from './getSiteCopy';

describe('site copy', () => {
  const copy = getSiteCopy();

  it('has every text filled in', () => {
    for (const [key, value] of Object.entries(copy)) {
      expect(value, key).not.toHaveLength(0);
    }
  });

  it('has the four features, the five questions of the design and the contact question', () => {
    expect(copy.features).toHaveLength(4);
    expect(copy.faq).toHaveLength(6);
    expect(copy.features[0]?.title).toBe('Play calling em tempo real');
    expect(copy.faq[4]?.question).toBe('O jogo vai estar em português?');
    expect(copy.faq[5]).toMatchObject({
      question: 'Como falo com vocês?',
      email: 'redzonebossgame@gmail.com',
    });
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
