import { beforeEach, describe, expect, it, vi } from 'vitest';

import MaintenancePage from './page';

const verifyPlayer = vi.fn();
let open = false;
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => open }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

const account = (flags: { invited: boolean; admin: boolean }) => ({
  authUserId: 'u',
  userId: 'u',
  teamId: null,
  career: null,
  ...flags,
});

describe('the maintenance page', () => {
  beforeEach(() => {
    open = false;
    verifyPlayer.mockResolvedValue(null);
  });

  it('shows the maintenance screen to a visitor while the game is closed', async () => {
    expect((await MaintenancePage()).props).toEqual({ signedIn: false });
  });

  it('offers signing out to an account that may not play', async () => {
    verifyPlayer.mockResolvedValue(account({ invited: false, admin: false }));

    expect((await MaintenancePage()).props).toEqual({ signedIn: true });
  });

  it('sends a visitor to the game once it is open', async () => {
    open = true;

    await expect(MaintenancePage()).rejects.toEqual(redirectTo('/play'));
  });

  it.each([
    { invited: true, admin: false },
    { invited: false, admin: true },
  ])('sends an account that may play to the game while it is closed: %o', async (flags) => {
    verifyPlayer.mockResolvedValue(account(flags));

    await expect(MaintenancePage()).rejects.toEqual(redirectTo('/play'));
  });
});
