import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readGameButtonState } from './readGameButtonState';

let open = false;
let hasSession = false;
let finishConnection: () => void = () => undefined;
let connectionDone = true;
const readFlag = vi.fn(() => Promise.resolve(open));
const readSession = vi.fn(() => Promise.resolve(hasSession));

vi.mock('next/server', () => ({
  connection: () =>
    connectionDone
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          finishConnection = resolve;
        }),
}));

vi.mock('@/lib/gameAvailability', () => ({
  isGameOpen: () => readFlag(),
}));

vi.mock('@/lib/readGameSession', () => ({
  readGameSession: () => readSession(),
}));

describe('readGameButtonState', () => {
  beforeEach(() => {
    open = false;
    hasSession = false;
    connectionDone = true;
    readFlag.mockClear();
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

  it('reads the game flag only after the request is known', async () => {
    connectionDone = false;

    const state = readGameButtonState();
    await Promise.resolve();

    expect(readFlag).not.toHaveBeenCalled();

    finishConnection();

    await expect(state).resolves.toBeNull();
    expect(readFlag).toHaveBeenCalledOnce();
  });
});
