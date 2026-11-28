// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ACCOUNT_ORIGIN_COOKIE,
  decodeAccountOrigin,
  encodeAccountOrigin,
  forgetAccountOrigin,
  keepFirstAccountOrigin,
} from './accountOriginCookie';

const X = { utmSource: 'x', utmMedium: 'social', utmCampaign: 'perfil', referrerDomain: null };
const INSTAGRAM = {
  utmSource: 'instagram',
  utmMedium: null,
  utmCampaign: null,
  referrerDomain: null,
};

function cookieWrites() {
  const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
  return vi.spyOn(document, 'cookie', 'set').mockImplementation((value: string) => {
    descriptor.set!.call(document, value);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  document.cookie = `${ACCOUNT_ORIGIN_COOKIE}=; Path=/; Max-Age=0`;
});

describe("the first visit's origin kept in the browser", () => {
  it('keeps it for 30 days for every page of the site', () => {
    const writes = cookieWrites();

    keepFirstAccountOrigin(X);

    expect(writes).toHaveBeenCalledTimes(1);
    const written = writes.mock.calls[0]![0];
    expect(written).toContain(`${ACCOUNT_ORIGIN_COOKIE}=${encodeAccountOrigin(X)}`);
    expect(written).toContain('Path=/');
    expect(written).toContain('Max-Age=2592000');
    expect(written).toContain('SameSite=Lax');
  });

  it('never replaces the first one', () => {
    keepFirstAccountOrigin(X);
    const writes = cookieWrites();

    keepFirstAccountOrigin(INSTAGRAM);

    expect(writes).not.toHaveBeenCalled();
    expect(document.cookie).toContain(encodeAccountOrigin(X));
  });

  it('reads back what it wrote, and nothing from garbage', () => {
    expect(decodeAccountOrigin(encodeAccountOrigin(X))).toEqual(X);
    expect(decodeAccountOrigin(JSON.stringify(X))).toEqual(X);
    expect(decodeAccountOrigin('%7Bnot json')).toBeNull();
    expect(decodeAccountOrigin(undefined)).toBeNull();
  });

  it('forgets it', () => {
    keepFirstAccountOrigin(X);
    const writes = cookieWrites();

    forgetAccountOrigin();

    expect(writes.mock.calls[0]![0]).toContain('Max-Age=0');
    expect(document.cookie).not.toContain(ACCOUNT_ORIGIN_COOKIE);
  });
});
