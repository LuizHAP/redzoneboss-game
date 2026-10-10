import { describe, expect, it } from 'vitest';

import { gameButtonLabel } from './gameButtonLabel';

describe('gameButtonLabel', () => {
  it('invites a visitor without a session to play', () => {
    expect(gameButtonLabel('pt-BR', false)).toBe('Jogar');
    expect(gameButtonLabel('en-US', false)).toBe('Play');
  });

  it('invites a player with a session to continue', () => {
    expect(gameButtonLabel('pt-BR', true)).toBe('Continuar');
    expect(gameButtonLabel('en-US', true)).toBe('Continue');
  });
});
