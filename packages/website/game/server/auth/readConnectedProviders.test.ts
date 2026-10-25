import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetConnectedProviders, readConnectedProviders } from './readConnectedProviders';

const fetchSettings = vi.fn();

function settings(external: Record<string, boolean>) {
  return Promise.resolve(new Response(JSON.stringify({ external }), { status: 200 }));
}

beforeEach(() => {
  forgetConnectedProviders();
  vi.stubGlobal('fetch', fetchSettings);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54421');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  fetchSettings.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('the sign-in providers connected in Supabase', () => {
  it("are the ones Supabase Auth's settings say have their credentials, in the buttons order", async () => {
    fetchSettings.mockReturnValue(
      settings({ email: true, discord: true, github: true, google: true, apple: false })
    );

    expect(await readConnectedProviders()).toEqual(['google', 'discord']);
    expect(fetchSettings).toHaveBeenCalledWith(
      'http://127.0.0.1:54421/auth/v1/settings',
      expect.objectContaining({
        headers: { apikey: 'sb_publishable_test' },
      })
    );
  });

  it('keeps the answer for a minute', async () => {
    fetchSettings.mockReturnValue(settings({ google: true }));
    await readConnectedProviders({ now: 0 });
    fetchSettings.mockReturnValue(settings({ google: false }));

    expect(await readConnectedProviders({ now: 59_000 })).toEqual(['google']);
    expect(await readConnectedProviders({ now: 61_000 })).toEqual([]);
  });

  it('keeps the last answer when Supabase cannot be read, and shows none before any answer', async () => {
    fetchSettings.mockRejectedValue(new Error('timeout'));
    expect(await readConnectedProviders({ now: 0 })).toEqual([]);

    fetchSettings.mockReturnValue(settings({ apple: true }));
    await readConnectedProviders({ now: 61_000 });
    fetchSettings.mockResolvedValue(new Response('down', { status: 503 }));

    expect(await readConnectedProviders({ now: 122_000 })).toEqual(['apple']);
  });

  it('asks Supabase again on a fresh read, and keeps the last answer when that read fails', async () => {
    fetchSettings.mockReturnValue(settings({ google: true }));
    await readConnectedProviders({ now: 0 });
    fetchSettings.mockReturnValue(settings({ google: true, discord: true }));

    expect(await readConnectedProviders({ now: 1_000, fresh: true })).toEqual([
      'google',
      'discord',
    ]);

    fetchSettings.mockRejectedValue(new Error('timeout'));
    expect(await readConnectedProviders({ now: 2_000, fresh: true })).toEqual([
      'google',
      'discord',
    ]);
    expect(await readConnectedProviders({ now: 3_000 })).toEqual(['google', 'discord']);
  });
});
