import { afterEach, describe, expect, it, vi } from 'vitest';

import GameEntryPage from './page';

const request = vi.hoisted(() => ({ gpc: null as string | null }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => (name === 'sec-gpc' ? request.gpc : null) }),
}));

const ID = 'AbCd1234EfGh5678';
const KEY = 'pk_test_local_000000000000';

const verifyPlayer = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => false }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

afterEach(() => {
  vi.unstubAllEnvs();
  request.gpc = null;
});

describe('the game entry', () => {
  it('sends a visitor without a session to sign in', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/login'));
  });

  it('sends a player without a career to choose a franchise', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: true,
      admin: false,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/franchise'));
  });

  it('sends a player with a career to its Central', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      career: { id: 'c', teamId: 'GB', seasonId: 's' },
      invited: true,
      admin: false,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('sends an account neither invited nor admin to the maintenance page while the game is closed', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: false,
      admin: false,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/maintenance'));
  });

  it('lets an admin in while the game is closed', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: false,
      admin: true,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/franchise'));
  });

  it('asks an account a provider made to choose its username before anything else', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: true,
      admin: false,
      usernameChosen: false,
    });

    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: '/play/roster' }) })
    ).rejects.toEqual(redirectTo('/play/username?returnUrl=%2Fplay%2Froster'));
  });

  it('returns a player to the game page they signed in from', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      career: { id: 'c', teamId: 'GB', seasonId: 's' },
      invited: true,
      admin: false,
      usernameChosen: true,
    });

    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: '/play/roster' }) })
    ).rejects.toEqual(redirectTo('/play/roster'));
  });

  it('ignores a return address outside the game, or the entry itself', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      career: { id: 'c', teamId: 'GB', seasonId: 's' },
      invited: true,
      admin: false,
      usernameChosen: true,
    });

    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: 'https://evil.test/' }) })
    ).rejects.toEqual(redirectTo('/play/dashboard'));
    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: '/play' }) })
    ).rejects.toEqual(redirectTo('/play/dashboard'));
  });
});

describe('the game entry for a visitor from mamãe virei dev', () => {
  const player = (overrides: Record<string, unknown> = {}) => ({
    authUserId: 'u',
    userId: 'u',
    teamId: 'GB',
    career: { id: 'c', teamId: 'GB', seasonId: 's' },
    invited: true,
    admin: false,
    usernameChosen: true,
    ...overrides,
  });
  const entry = (params: Record<string, string | string[]>) =>
    GameEntryPage({ searchParams: Promise.resolve(params) });

  it('carries the id to the login', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
    verifyPlayer.mockResolvedValue(null);

    await expect(entry({ mvd_cid: ID })).rejects.toEqual(redirectTo(`/play/login?mvd_cid=${ID}`));
  });

  it('carries the id to the maintenance page', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
    verifyPlayer.mockResolvedValue(player({ invited: false }));

    await expect(entry({ mvd_cid: ID })).rejects.toEqual(redirectTo(`/maintenance?mvd_cid=${ID}`));
  });

  it('carries the id to the username page, with or without a return address', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
    verifyPlayer.mockResolvedValue(player({ usernameChosen: false }));

    await expect(entry({ mvd_cid: ID })).rejects.toEqual(
      redirectTo(`/play/username?mvd_cid=${ID}`)
    );
    await expect(entry({ mvd_cid: ID, returnUrl: '/play/roster' })).rejects.toEqual(
      redirectTo(`/play/username?returnUrl=%2Fplay%2Froster&mvd_cid=${ID}`)
    );
  });

  it('carries the id to the return address', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
    verifyPlayer.mockResolvedValue(player());

    await expect(entry({ mvd_cid: ID, returnUrl: '/play/roster' })).rejects.toEqual(
      redirectTo(`/play/roster?mvd_cid=${ID}`)
    );
  });

  it('carries the id to the franchise choice and to the Central', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
    verifyPlayer.mockResolvedValue(player({ career: null, teamId: null }));
    await expect(entry({ mvd_cid: ID })).rejects.toEqual(
      redirectTo(`/play/franchise?mvd_cid=${ID}`)
    );

    verifyPlayer.mockResolvedValue(player());
    await expect(entry({ mvd_cid: ID })).rejects.toEqual(
      redirectTo(`/play/dashboard?mvd_cid=${ID}`)
    );
  });

  it.each([
    ['an invalid id', { mvd_cid: 'abc' }, true],
    ['the id twice', { mvd_cid: [ID, 'ZzZz9999YyYy0000'] }, true],
    ['the key unset', { mvd_cid: ID }, false],
    ['Sec-GPC: 1', { mvd_cid: ID }, true],
  ])('leaves every target as it was for %s', async (_label, params, keySet) => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', keySet ? KEY : '');
    request.gpc = _label === 'Sec-GPC: 1' ? '1' : null;

    verifyPlayer.mockResolvedValue(null);
    await expect(entry(params)).rejects.toEqual(redirectTo('/play/login'));
    verifyPlayer.mockResolvedValue(player({ invited: false }));
    await expect(entry(params)).rejects.toEqual(redirectTo('/maintenance'));
    verifyPlayer.mockResolvedValue(player({ usernameChosen: false }));
    await expect(entry(params)).rejects.toEqual(redirectTo('/play/username'));
    verifyPlayer.mockResolvedValue(player({ career: null, teamId: null }));
    await expect(entry(params)).rejects.toEqual(redirectTo('/play/franchise'));
    verifyPlayer.mockResolvedValue(player());
    await expect(entry(params)).rejects.toEqual(redirectTo('/play/dashboard'));
  });
});
