import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetDemoAvailability, isDemoOpen } from './demoAvailability';

const maybeSingle = vi.fn();
const abortSignal = vi.fn((_signal: AbortSignal) => ({ maybeSingle }));
const eq = vi.fn(() => ({ abortSignal }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));
const createApiClient = vi.fn(() => ({ from }));

vi.mock('@/lib/supabase/api', () => ({
  createApiClient: () => createApiClient(),
}));

describe('isDemoOpen', () => {
  beforeEach(() => {
    forgetDemoAvailability();
    maybeSingle.mockReset();
    createApiClient.mockClear();
    from.mockClear();
  });

  it('opens the demo when the demo flag is on', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });

    await expect(isDemoOpen()).resolves.toBe(true);
    expect(from).toHaveBeenCalledWith('feature_flags');
    expect(eq).toHaveBeenCalledWith('key', 'demo');
  });

  it('keeps the demo closed when the flag is off', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });

    await expect(isDemoOpen()).resolves.toBe(false);
  });

  it('keeps the demo closed when the flag row is missing', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(isDemoOpen()).resolves.toBe(false);
  });

  it('keeps the demo closed when the flag cannot be read', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: new Error('network') });

    await expect(isDemoOpen()).resolves.toBe(false);
  });

  it('keeps the demo closed without Supabase configured', async () => {
    createApiClient.mockImplementationOnce(() => {
      throw new Error('Missing Supabase environment variables');
    });

    await expect(isDemoOpen()).resolves.toBe(false);
  });

  // A read with no limit would hold a demo step as it once held a live snap.
  it('gives up on a read after 2 seconds', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });

    await isDemoOpen();

    const signal = abortSignal.mock.calls[0]?.[0];
    expect(signal).toBeInstanceOf(AbortSignal);
    await new Promise((resolve) => setTimeout(resolve, 2_050));
    expect(signal?.aborted).toBe(true);
  });

  it('keeps the last answer read when a later read fails, so a demo in progress stays open', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });
    await isDemoOpen(1_000);
    maybeSingle.mockResolvedValue({ data: null, error: new Error('AbortError: timed out') });

    await expect(isDemoOpen(16_000)).resolves.toBe(true);
  });

  it('keeps the answer for 15 seconds, then reads the flag again', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });
    await isDemoOpen(1_000);
    maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });

    await expect(isDemoOpen(15_999)).resolves.toBe(true);
    await expect(isDemoOpen(16_000)).resolves.toBe(false);
    expect(maybeSingle).toHaveBeenCalledTimes(2);
  });
});
