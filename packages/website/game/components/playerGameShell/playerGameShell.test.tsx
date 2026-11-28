import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PlayerGameShell } from './playerGameShell';

const verifyPlayer = vi.fn();
const getMyTeam = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/me/getMyTeam', () => ({ getMyTeam: (p: unknown) => getMyTeam(p) }));
vi.mock('@game/components/gameShell/gameShell', () => ({ GameShell: () => null }));
vi.mock('@/components/accountOriginCapture/accountOriginCapture', () => ({
  AccountOriginCapture: () => null,
}));

async function rendered() {
  const element = await PlayerGameShell({ children: 'screen' });
  const [capture, shell] = element.props.children;
  return { capture, shell };
}

const TEAM = { id: 'GB', name: 'Packers', city: 'Green Bay' };

describe('the game shell the server reads for the player', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hands the shell the signed-in player's team, read on the server", async () => {
    const player = {
      authUserId: 'user-1',
      userId: 'user-1',
      teamId: 'GB',
      username: 'coach_green',
    };
    verifyPlayer.mockResolvedValue(player);
    getMyTeam.mockResolvedValue(TEAM);

    const { shell } = await rendered();

    expect(getMyTeam).toHaveBeenCalledWith(player);
    expect(shell.props).toEqual({
      team: TEAM,
      isAdmin: false,
      username: 'coach_green',
      children: 'screen',
    });
  });

  it('tells the shell the player is an admin', async () => {
    verifyPlayer.mockResolvedValue({ authUserId: 'user-1', userId: 'user-1', admin: true });
    getMyTeam.mockResolvedValue(TEAM);

    const { shell } = await rendered();

    expect(shell.props.isAdmin).toBe(true);
  });

  it('hands it no team without a session', async () => {
    verifyPlayer.mockResolvedValue(null);

    const { shell } = await rendered();

    expect(shell.props).toMatchObject({ team: null, isAdmin: false, username: null });
    expect(getMyTeam).not.toHaveBeenCalled();
  });

  it("forgets the first visit's origin kept in the browser once the account exists", async () => {
    verifyPlayer.mockResolvedValue({ authUserId: 'user-1', userId: 'user-1' });
    getMyTeam.mockResolvedValue(TEAM);

    expect((await rendered()).capture.props).toEqual({ forget: true });
  });

  it('keeps the origin in the browser for a visitor without an account', async () => {
    verifyPlayer.mockResolvedValue(null);

    expect((await rendered()).capture.props).toEqual({ forget: false });
  });
});
