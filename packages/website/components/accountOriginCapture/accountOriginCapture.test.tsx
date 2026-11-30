// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountOriginCapture } from './accountOriginCapture';

import { ACCOUNT_ORIGIN_COOKIE, decodeAccountOrigin } from '@/lib/campaign/accountOriginCookie';

const origin = vi.hoisted(() => ({ on: true }));
vi.mock('@/lib/campaign/accountOriginSwitch', () => ({
  get ACCOUNT_ORIGIN_ENABLED() {
    return origin.on;
  },
}));

function keptOrigin() {
  const cookie = document.cookie
    .split('; ')
    .find((part) => part.startsWith(`${ACCOUNT_ORIGIN_COOKIE}=`));
  return cookie === undefined
    ? null
    : decodeAccountOrigin(cookie.slice(ACCOUNT_ORIGIN_COOKIE.length + 1));
}

function setReferrer(referrer: string) {
  Object.defineProperty(document, 'referrer', { configurable: true, value: referrer });
}

beforeEach(() => {
  origin.on = true;
  setReferrer('');
});

afterEach(() => {
  vi.restoreAllMocks();
  document.cookie = `${ACCOUNT_ORIGIN_COOKIE}=; Path=/; Max-Age=0`;
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl;
});

describe("the capture of the first visit's origin", () => {
  it('reads and keeps nothing while the switch is off', () => {
    origin.on = false;
    window.history.replaceState(null, '', '/?utm_source=x');
    const referrer = vi.fn(() => 'https://t.co/');
    Object.defineProperty(document, 'referrer', { configurable: true, get: referrer });
    const search = vi.spyOn(URLSearchParams.prototype, 'get');

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toBeNull();
    expect(referrer).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
  });

  it('keeps nothing for a group invite link while the switch is off', () => {
    origin.on = false;
    window.history.replaceState(
      null,
      '',
      '/group/K7M4QX9P?utm_source=group&utm_medium=invite&utm_campaign=2f8c1d7e-0000-4000-8000-000000000001'
    );

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toBeNull();
  });

  it("keeps a group invite link's three values once, and the first one when opened again", () => {
    window.history.replaceState(
      null,
      '',
      '/group/K7M4QX9P?utm_source=group&utm_medium=invite&utm_campaign=2f8c1d7e-0000-4000-8000-000000000001'
    );
    render(<AccountOriginCapture />);
    window.history.replaceState(null, '', '/group/OTHERONE?utm_source=group&utm_campaign=other');

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toEqual({
      utmSource: 'group',
      utmMedium: 'invite',
      utmCampaign: '2f8c1d7e-0000-4000-8000-000000000001',
      referrerDomain: null,
    });
  });

  it("keeps the address's campaign", () => {
    window.history.replaceState(null, '', '/?utm_source=x&utm_medium=social&utm_campaign=perfil');

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toEqual({
      utmSource: 'x',
      utmMedium: 'social',
      utmCampaign: 'perfil',
      referrerDomain: null,
    });
  });

  it('keeps the first visit when a later one comes from elsewhere', () => {
    window.history.replaceState(null, '', '/?utm_source=x');
    render(<AccountOriginCapture />);
    window.history.replaceState(null, '', '/?utm_source=instagram');

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toMatchObject({ utmSource: 'x' });
  });

  it('keeps nothing when the browser asks not to be tracked', () => {
    (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl = true;
    window.history.replaceState(null, '', '/?utm_source=x');

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toBeNull();
  });

  it('forgets a kept origin when the browser asks not to be tracked', () => {
    window.history.replaceState(null, '', '/?utm_source=x');
    render(<AccountOriginCapture />);
    (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl = true;

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toBeNull();
  });

  it('reads neither the address nor the referrer once an origin is kept', () => {
    window.history.replaceState(null, '', '/?utm_source=x');
    render(<AccountOriginCapture />);
    const referrer = vi.fn(() => 'https://t.co/');
    Object.defineProperty(document, 'referrer', { configurable: true, get: referrer });
    const search = vi.spyOn(URLSearchParams.prototype, 'get');

    render(<AccountOriginCapture />);

    expect(referrer).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
  });

  it("keeps the referring site's domain", () => {
    setReferrer('https://t.co/abc?x=1');

    render(<AccountOriginCapture />);

    expect(keptOrigin()).toEqual({
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      referrerDomain: 't.co',
    });
  });

  it('forgets the kept origin once the account exists', () => {
    window.history.replaceState(null, '', '/?utm_source=x');
    render(<AccountOriginCapture />);

    render(<AccountOriginCapture forget />);

    expect(keptOrigin()).toBeNull();
  });

  it("leaves the waiting list's campaign alone", () => {
    window.history.replaceState(null, '', '/?utm_source=x');

    render(<AccountOriginCapture />);

    expect(sessionStorage.getItem('rzb-campaign')).toBeNull();
  });
});
