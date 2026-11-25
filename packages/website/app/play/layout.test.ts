import { describe, expect, it, vi } from 'vitest';

import { metadata } from './layout';

vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: 'font-barlow' }),
  Oswald: () => ({ variable: 'font-oswald' }),
}));
vi.mock('@game/components/playerGameShell/playerGameShell', () => ({
  PlayerGameShell: () => null,
}));
vi.mock('@/components/gameLeagueIdentity/gameLeagueIdentity', () => ({
  GameLeagueIdentity: () => null,
}));

describe('the game layout metadata', () => {
  it('takes the site icons instead of the old helmet logo', () => {
    expect(metadata.icons).toBeUndefined();
    expect(metadata.openGraph).not.toHaveProperty('images');
  });

  it('keeps every game page out of search results', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
