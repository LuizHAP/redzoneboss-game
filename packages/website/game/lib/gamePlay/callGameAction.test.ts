import { UnrecognizedActionError } from 'next/dist/client/components/unrecognized-action-error';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { callGameAction } from './callGameAction';

const reload = vi.fn();

beforeEach(() => {
  window.sessionStorage.clear();
  vi.stubGlobal('location', { ...window.location, reload });
});

afterEach(() => {
  vi.unstubAllGlobals();
  reload.mockReset();
});

const deployedAway = () => Promise.reject(new UnrecognizedActionError('Server Action not found'));

describe('a game action called by a page from before a deploy', () => {
  it('reloads the page once, so the game reopens on the new server', async () => {
    void callGameAction(deployedAway);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
  });

  it('surfaces the error instead of reloading again when the reloaded page meets it too', async () => {
    void callGameAction(deployedAway);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());

    await expect(callGameAction(deployedAway)).rejects.toBeInstanceOf(UnrecognizedActionError);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('reloads again for a later deploy once an action went through', async () => {
    void callGameAction(deployedAway);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
    await callGameAction(() => Promise.resolve('played'));

    void callGameAction(deployedAway);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
  });

  it('leaves any other failure to the caller', async () => {
    await expect(callGameAction(() => Promise.reject(new Error('offline')))).rejects.toThrow(
      'offline'
    );
    expect(reload).not.toHaveBeenCalled();
  });
});
