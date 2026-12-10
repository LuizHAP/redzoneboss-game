// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MvdIdCapture } from './mvdIdCapture';

const KEY = 'pk_test_local_000000000000';
const ID = 'AbCd1234EfGh5678';

function scripts() {
  return Array.from(document.head.querySelectorAll('script'));
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  document.head.innerHTML = '';
  localStorage.clear();
  document.cookie = 'mvd_cid=; Path=/; Max-Age=0';
  window.history.replaceState(null, '', '/');
});

describe('keeping the id of a visitor from mamãe virei dev', () => {
  it('adds the plain tag for a valid id', () => {
    window.history.replaceState(null, '', `/?mvd_cid=${ID}&utm_source=mvd`);

    render(<MvdIdCapture />);

    const [script, ...rest] = scripts();
    expect(rest).toHaveLength(0);
    if (script === undefined) throw new Error('no script was added');
    expect(script.getAttribute('data-k')).toBe(KEY);
    expect(script.hasAttribute('data-evento')).toBe(false);
  });

  it.each([
    ['a short id', '/?mvd_cid=abc'],
    ['a 17 character id', `/?mvd_cid=${ID}X`],
    ['the id twice', `/?mvd_cid=${ID}&mvd_cid=ZzZz9999YyYy0000`],
    ['no id', '/'],
    ['only the sign-in parameters', '/?code=x&returnUrl=%2Fplay%2Froster'],
  ])('adds nothing for %s', (_label, address) => {
    window.history.replaceState(null, '', address);

    render(<MvdIdCapture />);

    expect(scripts()).toHaveLength(0);
  });

  it('touches nothing while the key is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');
    window.history.replaceState(null, '', `/?mvd_cid=${ID}`);
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const cookie = vi.spyOn(document, 'cookie', 'get');
    const search = vi.spyOn(URLSearchParams.prototype, 'get');
    const getAll = vi.spyOn(URLSearchParams.prototype, 'getAll');

    render(<MvdIdCapture />);

    expect(scripts()).toHaveLength(0);
    expect(getItem).not.toHaveBeenCalled();
    expect(cookie).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
    expect(getAll).not.toHaveBeenCalled();
  });
});

describe('Global Privacy Control', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: true });
  });

  afterEach(() => {
    delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl;
  });

  it('adds no tag and removes an id kept before', () => {
    window.history.replaceState(null, '', `/?mvd_cid=${ID}`);
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdIdCapture />);

    expect(scripts()).toHaveLength(0);
    expect(localStorage.getItem('mvd_cid')).toBeNull();
    expect(document.cookie).not.toContain('mvd_cid');
  });

  it('removes nothing while the key is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdIdCapture />);

    expect(localStorage.getItem('mvd_cid')).toBe(ID);
    expect(document.cookie).toContain('mvd_cid');
  });
});
