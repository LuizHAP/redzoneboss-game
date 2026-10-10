import { describe, expect, it } from 'vitest';

import { gamePaths, isGameReturnUrl, loginWithReturnUrl } from './gamePaths';

describe('isGameReturnUrl', () => {
  it.each(['/jogar', '/jogar/roster', '/jogar/standings?tab=stats&week=3', '/jogar/game/abc-123'])(
    'accepts %s',
    (value) => {
      expect(isGameReturnUrl(value)).toBe(true);
    }
  );

  it.each([
    '/',
    '/dashboard',
    '/jogarx',
    '/jogar-evil',
    '//evil.example.com',
    '//jogar',
    'https://evil.example.com/jogar',
    'jogar/roster',
    '/jogar/../admin',
    '/jogar/%2e%2e/admin',
    '/jogar\\..\\admin',
    '',
  ])('rejects %s', (value) => {
    expect(isGameReturnUrl(value)).toBe(false);
  });

  it('rejects values that are not strings', () => {
    expect(isGameReturnUrl(undefined)).toBe(false);
    expect(isGameReturnUrl(null)).toBe(false);
    expect(isGameReturnUrl(['/jogar'])).toBe(false);
  });
});

describe('gamePaths.game', () => {
  it('builds the live game address under /jogar', () => {
    expect(gamePaths.game('game-42')).toBe('/jogar/game/game-42');
  });

  it('keeps the id inside one path segment', () => {
    expect(gamePaths.game('a/b?c')).toBe('/jogar/game/a%2Fb%3Fc');
  });
});

describe('loginWithReturnUrl', () => {
  it('puts the encoded address in returnUrl', () => {
    const href = loginWithReturnUrl('/jogar/standings?tab=stats');

    expect(href).toBe('/jogar/login?returnUrl=%2Fjogar%2Fstandings%3Ftab%3Dstats');
    expect(new URLSearchParams(href.split('?')[1]).get('returnUrl')).toBe(
      '/jogar/standings?tab=stats'
    );
  });
});
