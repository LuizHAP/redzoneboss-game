import { beforeEach, describe, expect, it, vi } from 'vitest';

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

  it('sends a visitor without a session to sign in, back to the franchise page after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(open()).rejects.toEqual(redirectTo('/play/login?returnUrl=%2Fplay%2Ffranchise'));
  });

  it('sends a player who has a team to the Central, whatever the address asks', async () => {
    for (const admin of [true, false]) {
      verifyPlayer.mockResolvedValue({
        authUserId: 'u',
        userId: 'u',
        teamId: 'GB',
        invited: true,
        admin,
      });

      await expect(open()).rejects.toEqual(redirectTo('/play/dashboard'));
      await expect(open({ change: 'true' })).rejects.toEqual(redirectTo('/play/dashboard'));
    }
  });

  it('hands the screen the franchises and the team the address opens, with its roster', async () => {
    const page = await open({ team: 'GB' });

    expect(page.props).toEqual({
      franchises: [{ id: 'GB' }, { id: 'CHI' }],
      teamDetails: { id: 'GB', stadium: null, roster: [{ id: 'player-1' }] },
      careerDeleted: false,
    });
  });

  it('tells the screen the career was deleted when an admin without a team follows the restart address', async () => {
    expect((await open({ restarted: 'true' })).props).toMatchObject({ careerDeleted: true });
  });

  it('shows no deleted-career line to a player who is not an admin', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      invited: true,
      admin: false,
    });

    expect((await open({ restarted: 'true' })).props).toMatchObject({ careerDeleted: false });
  });

  it('shows no deleted-career line without the restart address', async () => {
    expect((await open()).props).toMatchObject({ careerDeleted: false });
  });

  it('sends an admin who has a team to the Central even with the restart address', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      invited: true,
      admin: true,
    });

    await expect(open({ restarted: 'true' })).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('opens no team for one that does not exist', async () => {
    expect((await open({ team: 'XYZ' })).props.teamDetails).toBeNull();
  });
});
