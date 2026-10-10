import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readGameSession } from './readGameSession';

const getClaims = vi.fn();
const createClient = vi.fn();
const hasEnvVars = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => createClient(),
}));

vi.mock('@/lib/utils', () => ({
  hasEnvVars: () => hasEnvVars(),
}));

describe('readGameSession', () => {
  beforeEach(() => {
    getClaims.mockReset();
    createClient.mockReset();
    hasEnvVars.mockReset();
    hasEnvVars.mockReturnValue(true);
    createClient.mockResolvedValue({ auth: { getClaims } });
  });

  it('reports a session when the cookies carry valid claims', async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: 'user-1' } }, error: null });

    await expect(readGameSession()).resolves.toBe(true);
  });

  it('reports no session when there are no claims', async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    await expect(readGameSession()).resolves.toBe(false);
  });

  it('reports no session when the claims fail to verify', async () => {
    getClaims.mockResolvedValue({ data: null, error: new Error('invalid JWT') });

    await expect(readGameSession()).resolves.toBe(false);
  });

  it('reports no session when the client cannot be created', async () => {
    createClient.mockRejectedValue(new Error('cookies unavailable'));

    await expect(readGameSession()).resolves.toBe(false);
  });

  it('reports no session without Supabase configured, without creating a client', async () => {
    hasEnvVars.mockReturnValue(false);

    await expect(readGameSession()).resolves.toBe(false);
    expect(createClient).not.toHaveBeenCalled();
  });
});
