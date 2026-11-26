import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FranchisePage from './page';

const verifyPlayer = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/league/listFranchises', () => ({
  listFranchises: async () => [{ id: 'GB' }, { id: 'CHI' }],
}));
vi.mock('@game/server/data/league/getFranchise', () => ({
  getFranchise: async (id: string) => (id === 'GB' ? { id: 'GB', stadium: null } : null),
}));
vi.mock('@game/server/data/league/getFranchiseRoster', () => ({
  getFranchiseRoster: async (id: string) => (id === 'GB' ? [{ id: 'player-1' }] : []),
}));
vi.mock('@game/screens/franchiseScreen/franchiseScreen', () => ({ FranchiseScreen: () => null }));

const open = (params: Record<string, string> = {}) =>
  FranchisePage({ searchParams: Promise.resolve(params) });
const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

describe('the franchise page', () => {
  beforeEach(() => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      invited: true,
      admin: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends a visitor without a session to sign in, back to the franchise page after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(open({ change: 'true' })).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Ffranchise%3Fchange%3Dtrue')
    );
  });

  it('sends a player who has a team to the Central unless they are changing it', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      invited: true,
      admin: true,
    });

    await expect(open()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect((await open({ change: 'true' })).props).toMatchObject({ isChangingFranchise: true });
  });

  it('never lets a player who is not an admin change team', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      invited: true,
      admin: false,
    });

    await expect(open({ change: 'true' })).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('never lets a player change team in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      invited: true,
      admin: true,
    });

    await expect(open({ change: 'true' })).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('hands the screen the franchises and the team the address opens, with its roster', async () => {
    const page = await open({ team: 'GB' });

    expect(page.props).toEqual({
      franchises: [{ id: 'GB' }, { id: 'CHI' }],
      teamDetails: { id: 'GB', stadium: null, roster: [{ id: 'player-1' }] },
      isChangingFranchise: false,
    });
  });

  it('opens no team for one that does not exist', async () => {
    expect((await open({ team: 'XYZ' })).props.teamDetails).toBeNull();
  });
});
