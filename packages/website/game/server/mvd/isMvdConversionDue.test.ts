import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { isMvdConversionDue } from './isMvdConversionDue';

const request = vi.hoisted(() => ({ gpc: null as string | null }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => (name === 'sec-gpc' ? request.gpc : null) }),
}));

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000');
});

afterEach(() => {
  vi.unstubAllEnvs();
  request.gpc = null;
});

describe('whether the player owes mamãe virei dev a conversion', () => {
  it('is due for an account counted a minute ago', async () => {
    expect(await isMvdConversionDue({ signupCountedAt: minutesAgo(1) })).toBe(true);
  });

  it('is not due while the key is unset', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');

    expect(await isMvdConversionDue({ signupCountedAt: minutesAgo(1) })).toBe(false);
  });

  it('is not due for an account counted two days ago', async () => {
    expect(await isMvdConversionDue({ signupCountedAt: minutesAgo(2 * 24 * 60) })).toBe(false);
  });

  it('is not due when the request sends Sec-GPC: 1', async () => {
    request.gpc = '1';

    expect(await isMvdConversionDue({ signupCountedAt: minutesAgo(1) })).toBe(false);
  });

  it('is still due when Sec-GPC is 0', async () => {
    request.gpc = '0';

    expect(await isMvdConversionDue({ signupCountedAt: minutesAgo(1) })).toBe(true);
  });
});
