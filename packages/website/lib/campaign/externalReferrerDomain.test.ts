import { describe, expect, it } from 'vitest';

import { externalReferrerDomain } from './externalReferrerDomain';

const OWN = 'redzoneboss.com';

describe('the domain of the site that sent the visitor', () => {
  it('keeps only the host of another site', () => {
    expect(externalReferrerDomain('https://t.co/abc?x=1', OWN)).toBe('t.co');
    expect(externalReferrerDomain('https://www.Google.com/search?q=redzone', OWN)).toBe(
      'www.google.com'
    );
  });

  it.each([
    'https://redzoneboss.com/partners',
    'https://www.redzoneboss.com/',
    'https://preview.example.app/play',
    'http://localhost:3000/',
  ])('keeps nothing for the site itself: %s', (referrer) => {
    expect(externalReferrerDomain(referrer, 'preview.example.app')).toBeNull();
  });

  it.each([
    'http://192.168.0.1/page',
    'http://127.0.0.1:8080/',
    'https://[2001:db8::1]/',
    'http://[::1]/',
  ])('keeps nothing for an address by IP or loopback: %s', (referrer) => {
    expect(externalReferrerDomain(referrer, OWN)).toBeNull();
  });

  it('keeps nothing without a referrer or with one that is not a web address', () => {
    expect(externalReferrerDomain('', OWN)).toBeNull();
    expect(externalReferrerDomain('not a url', OWN)).toBeNull();
    expect(externalReferrerDomain('android-app://com.google.android.gm/', OWN)).toBeNull();
  });
});
