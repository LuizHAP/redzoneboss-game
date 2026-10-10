import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readGameButtonState } from './readGameButtonState';

let open = false;
let hasSession = false;
const readSession = vi.fn(() => Promise.resolve(hasSession));

vi.mock('@/lib/gameAvailability', () => ({
  isGameOpen: () => Promise.resolve(open),
}));

vi.mock('@/lib/readGameSession', () => ({
  readGameSession: () => readSession(),
}));

describe('readGameButtonState', () => {
  beforeEach(() => {
    open = false;
    hasSession = false;
    readSession.mockClear();
  });

  it('gives no button while the game is closed, without reading the session', async () => {
    hasSession = true;

    await expect(readGameButtonState()).resolves.toBeNull();
    expect(readSession).not.toHaveBeenCalled();
  });

  it('gives the session state while the game is open', async () => {
    open = true;

    await expect(readGameButtonState()).resolves.toEqual({ hasSession: false });

    hasSession = true;

    await expect(readGameButtonState()).resolves.toEqual({ hasSession: true });
  });
});
