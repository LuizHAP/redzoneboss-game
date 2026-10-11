import { describe, expect, it } from 'vitest';

import { gameButtonLabel } from './gameButtonLabel';

describe('gameButtonLabel', () => {
  it('invites a visitor without a session to play', () => {
    expect(gameButtonLabel(false)).toBe('Jogar');
  });

  it('invites a player with a session to continue', () => {
    expect(gameButtonLabel(true)).toBe('Continuar');
  });
});
