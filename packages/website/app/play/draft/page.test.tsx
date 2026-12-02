import { beforeEach, describe, expect, it, vi } from 'vitest';

import DraftPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getDraftPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/draft/getDraftPage', () => ({
  getDraftPage: (p: unknown) => getDraftPage(p),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/draftScreen/draftScreen', () => ({ DraftScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };

describe('the draft page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyPlayer.mockResolvedValue({ authUserId: 'u', invited: true, teamId: 't', career });
  });

  it('sends a visitor without a session to sign in, back to the draft after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(DraftPage()).rejects.toEqual(redirectTo('/play/login?returnUrl=%2Fplay%2Fdraft'));
    expect(getDraftPage).not.toHaveBeenCalled();
  });

  it('sends the coach to the Central when the year has no draft', async () => {
    getHub.mockResolvedValue({ draft: null, season: { year: 2027 } });
    getDraftPage.mockResolvedValue(null);

    await expect(DraftPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('renders the draft when there is one', async () => {
    getHub.mockResolvedValue({ draft: { state: 'waiting' }, season: { year: 2027 } });
    getDraftPage.mockResolvedValue({ state: 'waiting' });

    await expect(DraftPage()).resolves.toBeTruthy();
  });

  it('sends a league member to the Central before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, league: { id: 'l', groupId: 'g', deadlineAt: null } },
    });

    await expect(DraftPage()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect(getDraftPage).not.toHaveBeenCalled();
  });
});
