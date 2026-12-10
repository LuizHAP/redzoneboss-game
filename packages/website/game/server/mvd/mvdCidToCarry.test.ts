import { afterEach, describe, expect, it, vi } from 'vitest';

import { mvdCidToCarry } from './mvdCidToCarry';

const ID = 'AbCd1234EfGh5678';

const request = vi.hoisted(() => ({ gpc: null as string | null }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => (name === 'sec-gpc' ? request.gpc : null) }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  request.gpc = null;
});

describe('the id /play carries through its redirects', () => {
  it('answers a valid id when the key is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000');

    expect(await mvdCidToCarry(ID)).toBe(ID);
  });

  it.each([
    ['nothing', undefined],
    ['a short value', 'abc'],
    ['17 characters', `${ID}X`],
    ['the parameter twice', [ID, 'ZzZz9999YyYy0000']],
  ])('answers null for %s', async (_label, raw) => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000');

    expect(await mvdCidToCarry(raw)).toBeNull();
  });

  it('answers null for a valid id when the key is unset', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');

    expect(await mvdCidToCarry(ID)).toBeNull();
  });

  it('answers null for a valid id when the request sends Sec-GPC: 1', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000');
    request.gpc = '1';

    expect(await mvdCidToCarry(ID)).toBeNull();
  });

  it('still answers the id when Sec-GPC is 0', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000');
    request.gpc = '0';

    expect(await mvdCidToCarry(ID)).toBe(ID);
  });
});
