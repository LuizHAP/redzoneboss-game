import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetGameAvailability, isGameOpen } from './gameAvailability';

const maybeSingle = vi.fn();
const abortSignal = vi.fn((_signal: AbortSignal) => ({ maybeSingle }));
const eq = vi.fn(() => ({ abortSignal }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));
const createApiClient = vi.fn(() => ({ from }));

vi.mock('@/lib/supabase/api', () => ({
  createApiClient: () => createApiClient(),
}));

describe('isGameOpen', () => {
  beforeEach(() => {
    forgetGameAvailability();
    maybeSingle.mockReset();
    createApiClient.mockClear();
    from.mockClear();
  });

  it('opens the game when the game flag is on', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });

    await expect(isGameOpen()).resolves.toBe(true);
    expect(from).toHaveBeenCalledWith('feature_flags');
    expect(eq).toHaveBeenCalledWith('key', 'game');
  });

  it('keeps the game closed when the flag is off', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });

    await expect(isGameOpen()).resolves.toBe(false);
  });

  it('keeps the game closed when the flag row is missing', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(isGameOpen()).resolves.toBe(false);
  });

  it('keeps the game closed when the flag cannot be read', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: new Error('network') });

    await expect(isGameOpen()).resolves.toBe(false);
  });

  it('keeps the game closed without Supabase configured', async () => {
    createApiClient.mockImplementationOnce(() => {
      throw new Error('Missing Supabase environment variables');
    });

    await expect(isGameOpen()).resolves.toBe(false);
  });

  // A read with no limit held a live snap 57 s in production (2026-10-22): the game paused on the
  // browser's 15 s timeout.
  it('gives up on a read after 2 seconds', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });

    await isGameOpen();

    const signal = abortSignal.mock.calls[0]?.[0];
    expect(signal).toBeInstanceOf(AbortSignal);
    await new Promise((resolve) => setTimeout(resolve, 2_050));
    expect(signal?.aborted).toBe(true);
  });

  it('keeps the last answer read when a later read fails, so a game in progress stays open', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });
    await isGameOpen(1_000);
    maybeSingle.mockResolvedValue({ data: null, error: new Error('AbortError: timed out') });

    await expect(isGameOpen(16_000)).resolves.toBe(true);
  });

  it('keeps the answer for 15 seconds, then reads the flag again', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });
    await isGameOpen(1_000);
    maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });

    await expect(isGameOpen(15_999)).resolves.toBe(true);
    await expect(isGameOpen(16_000)).resolves.toBe(false);
    expect(maybeSingle).toHaveBeenCalledTimes(2);
  });
});
