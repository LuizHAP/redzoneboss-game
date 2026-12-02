import { beforeEach, describe, expect, it, vi } from 'vitest';

import FiredPage from './page';

const verifyPlayer = vi.fn();
const getDismissal = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/job/getDismissal', () => ({
  getDismissal: (p: unknown) => getDismissal(p),
}));
vi.mock('@game/screens/firedScreen/firedScreen', () => ({ FiredScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };

describe('the fired page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(FiredPage()).rejects.toEqual(redirectTo('/play/login?returnUrl=%2Fplay%2Ffired'));
  });

  it('sends a coach who was not dismissed to the Central', async () => {
    verifyPlayer.mockResolvedValue({ authUserId: 'u', teamId: 't', invited: true, career });

    await expect(FiredPage()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect(getDismissal).not.toHaveBeenCalled();
  });

  it('sends a dismissed coach with nothing open to the Central', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, dismissed: true },
    });
    getDismissal.mockResolvedValue(null);

    await expect(FiredPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('hands the screen the dismissal of a dismissed coach', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, dismissed: true },
    });
    getDismissal.mockResolvedValue({ id: 'd' });

    const page = await FiredPage();

    expect(page.props).toEqual({ dismissal: { id: 'd' } });
  });

  it('sends a league member to the Central before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, league: { id: 'l', groupId: 'g', deadlineAt: null } },
    });

    await expect(FiredPage()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect(getDismissal).not.toHaveBeenCalled();
  });
});
