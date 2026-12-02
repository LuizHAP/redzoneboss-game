import { beforeEach, describe, expect, it, vi } from 'vitest';

import MarketPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getMarketPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/market/getMarketPage', () => ({
  getMarketPage: (p: unknown, f: unknown) => getMarketPage(p, f),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/marketScreen/marketScreen', () => ({ MarketScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };

describe('the market page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in, back to the market after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(MarketPage({ searchParams: Promise.resolve({}) })).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fmarket')
    );
    expect(getMarketPage).not.toHaveBeenCalled();
  });

  it('sends a dismissed coach to the fired screen before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, dismissed: true },
    });

    await expect(MarketPage({ searchParams: Promise.resolve({}) })).rejects.toEqual(
      redirectTo('/play/fired')
    );
    expect(getMarketPage).not.toHaveBeenCalled();
  });

  it("reads the player's market with the filters of the address, and the Central", async () => {
    const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't', market: { freeAgentCount: 37 } });
    getMarketPage.mockResolvedValue({ cap: {} });

    const result = await MarketPage({
      searchParams: Promise.resolve({ tab: 'free_agents', position: 'WR', minOverall: '75' }),
    });

    expect(getMarketPage).toHaveBeenCalledWith(expect.objectContaining({ teamId: 't', career }), {
      position: 'WR',
      minOverall: 75,
      maxAge: null,
      view: 'all',
    });
    expect(getHub).toHaveBeenCalledWith(expect.objectContaining({ teamId: 't' }));
    expect(JSON.stringify(result)).toContain('"poolCount":37');
  });

  it('sends a league member to the Central before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, league: { id: 'l', groupId: 'g', deadlineAt: null } },
    });

    await expect(MarketPage({ searchParams: Promise.resolve({}) })).rejects.toEqual(
      redirectTo('/play/dashboard')
    );
    expect(getMarketPage).not.toHaveBeenCalled();
  });
});
