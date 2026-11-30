import { describe, expect, it } from 'vitest';

import { WHATS_NEW_ANCHOR, gamePaths, isGameReturnUrl, loginWithReturnUrl } from './gamePaths';

import { isCareerPath } from '@game/lib/career/careerPaths';

describe('isGameReturnUrl', () => {
  it.each(['/play', '/play/roster', '/play/standings?tab=stats&week=3', '/play/game/abc-123'])(
    'accepts %s',
    (value) => {
      expect(isGameReturnUrl(value)).toBe(true);
    }
  );

  it.each([
    '/',
    '/dashboard',
    '/playx',
    '/play-evil',
    '//evil.example.com',
    '//play',
    'https://evil.example.com/play',
    'play/roster',
    '/play/../admin',
    '/play/%2e%2e/admin',
    '/play\\..\\admin',
    '',
  ])('rejects %s', (value) => {
    expect(isGameReturnUrl(value)).toBe(false);
  });

  it('rejects values that are not strings', () => {
    expect(isGameReturnUrl(undefined)).toBe(false);
    expect(isGameReturnUrl(null)).toBe(false);
    expect(isGameReturnUrl(['/play'])).toBe(false);
  });
});

describe('gamePaths ideas', () => {
  it('has the board, the form and the own list under /play, none of them a career path', () => {
    expect(gamePaths.ideas).toBe('/play/ideas');
    expect(gamePaths.ideasNew).toBe('/play/ideas/new');
    expect(gamePaths.ideasMine).toBe('/play/ideas/mine');
    for (const path of [gamePaths.ideas, gamePaths.ideasNew, gamePaths.ideasMine]) {
      expect(isGameReturnUrl(path)).toBe(true);
      expect(isCareerPath(path)).toBe(false);
    }
  });
});

describe('gamePaths.market', () => {
  it('is the market page under /play, a return address the game accepts', () => {
    expect(gamePaths.market).toBe('/play/market');
    expect(isGameReturnUrl(`${gamePaths.market}?tab=free_agents`)).toBe(true);
  });
});

describe('gamePaths.game', () => {
  it('builds the live game address under /play', () => {
    expect(gamePaths.game('game-42')).toBe('/play/game/game-42');
  });

  it('keeps the id inside one path segment', () => {
    expect(gamePaths.game('a/b?c')).toBe('/play/game/a%2Fb%3Fc');
  });
});

describe('loginWithReturnUrl', () => {
  it('puts the encoded address in returnUrl', () => {
    const href = loginWithReturnUrl('/play/standings?tab=stats');

    expect(href).toBe('/play/login?returnUrl=%2Fplay%2Fstandings%3Ftab%3Dstats');
    expect(new URLSearchParams(href.split('?')[1]).get('returnUrl')).toBe(
      '/play/standings?tab=stats'
    );
  });
});

describe("the What's new address", () => {
  it('points at the About page anchor', () => {
    expect(WHATS_NEW_ANCHOR).toBe('whats-new');
    expect(gamePaths.aboutWhatsNew).toBe('/play/about#whats-new');
  });
});

describe('the groups addresses', () => {
  it('builds the list, the create page and the join page, with or without a code', () => {
    expect(gamePaths.groups).toBe('/play/groups');
    expect(gamePaths.groupsNew).toBe('/play/groups/new');
    expect(gamePaths.groupsJoin()).toBe('/play/groups/join');
    expect(gamePaths.groupsJoin('K7M4QX9P')).toBe('/play/groups/join?code=K7M4QX9P');
  });

  it('builds a group page, with the board in the query unless it is the week', () => {
    expect(gamePaths.group('abc-1')).toBe('/play/groups/abc-1');
    expect(gamePaths.group('abc-1', 'week')).toBe('/play/groups/abc-1');
    expect(gamePaths.group('abc-1', 'season')).toBe('/play/groups/abc-1?board=season');
    expect(gamePaths.group('a/b')).toBe('/play/groups/a%2Fb');
  });

  it('are all return addresses the game accepts', () => {
    for (const path of [
      gamePaths.groups,
      gamePaths.groupsNew,
      gamePaths.groupsJoin(),
      gamePaths.groupsJoin('K7M4QX9P'),
      gamePaths.group('abc-1'),
      gamePaths.group('abc-1', 'career'),
    ]) {
      expect(isGameReturnUrl(path)).toBe(true);
    }
  });
});
