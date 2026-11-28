import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readRequestAccountOrigin } from './readRequestAccountOrigin';

import { encodeAccountOrigin } from '@/lib/campaign/accountOriginCookie';

const origin = vi.hoisted(() => ({ on: true }));
vi.mock('@/lib/campaign/accountOriginSwitch', () => ({
  get ACCOUNT_ORIGIN_ENABLED() {
    return origin.on;
  },
}));

const request = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  gpc: null as string | null,
  cookies: vi.fn(),
  headers: vi.fn(),
}));
vi.mock('next/headers', () => ({
  cookies: async () => {
    request.cookies();
    return {
      get: (name: string) =>
        name === 'rzb_origin' && request.cookie !== undefined
          ? { name, value: request.cookie }
          : undefined,
    };
  },
  headers: async () => {
    request.headers();
    return { get: (name: string) => (name === 'sec-gpc' ? request.gpc : null) };
  },
}));

const X = { utmSource: 'x', utmMedium: 'social', utmCampaign: 'perfil', referrerDomain: null };

beforeEach(() => {
  origin.on = true;
  request.cookie = decodeURIComponent(encodeAccountOrigin(X));
  request.gpc = null;
});

describe("the request's first-visit origin", () => {
  it('reads neither the cookie nor the headers while the switch is off', async () => {
    origin.on = false;

    expect(await readRequestAccountOrigin()).toBeNull();
    expect(request.cookies).not.toHaveBeenCalled();
    expect(request.headers).not.toHaveBeenCalled();
  });

  it('answers the origin the browser kept', async () => {
    expect(await readRequestAccountOrigin()).toEqual(X);
  });

  it('answers nothing when the browser asks not to be tracked', async () => {
    request.gpc = '1';

    expect(await readRequestAccountOrigin()).toBeNull();
  });

  it('answers nothing for a tampered cookie', async () => {
    request.cookie = JSON.stringify({
      ...X,
      utmSource: 'me@example.com',
      utmMedium: null,
      utmCampaign: null,
    });
    expect(await readRequestAccountOrigin()).toBeNull();

    request.cookie = JSON.stringify({ utmSource: 'a'.repeat(101) });
    expect(await readRequestAccountOrigin()).toBeNull();
  });
});
