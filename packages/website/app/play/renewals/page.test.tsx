import { beforeEach, describe, expect, it, vi } from 'vitest';

import RenewalsPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getRenewalsPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/renewals/getRenewalsPage', () => ({
  getRenewalsPage: (p: unknown) => getRenewalsPage(p),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/renewalsScreen/renewalsScreen', () => ({ RenewalsScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };

describe('the renewals page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyPlayer.mockResolvedValue({ authUserId: 'u', invited: true, teamId: 't', career });
  });

  it('sends a visitor without a session to sign in, back to renewals after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(RenewalsPage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Frenewals')
    );
    expect(getRenewalsPage).not.toHaveBeenCalled();
  });

  it('sends the coach to the Central when no contract ends', async () => {
    getHub.mockResolvedValue({ renewals: null });
    getRenewalsPage.mockResolvedValue(null);

    await expect(RenewalsPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('renders the renewals when contracts end', async () => {
    getHub.mockResolvedValue({ renewals: { total: 2 } });
    getRenewalsPage.mockResolvedValue({ rows: [{}] });

    await expect(RenewalsPage()).resolves.toBeTruthy();
  });

  it('sends a league member to the Central before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, league: { id: 'l', groupId: 'g', deadlineAt: null } },
    });

    await expect(RenewalsPage()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect(getRenewalsPage).not.toHaveBeenCalled();
  });
});
