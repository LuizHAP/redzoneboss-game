// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetKeptMvdId, hasKeptMvdId } from './keptMvdId';

const ID = 'AbCd1234EfGh5678';

function clearCookie() {
  document.cookie = 'mvd_cid=; Path=/; Max-Age=0';
}

beforeEach(() => {
  localStorage.clear();
  clearCookie();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('whether an id is kept for mamãe virei dev', () => {
  it('is kept when only the cookie holds a valid id', () => {
    document.cookie = `mvd_cid=${ID}; Path=/`;

    expect(hasKeptMvdId()).toBe(true);
  });

  it('is kept when only localStorage holds a valid id', () => {
    localStorage.setItem('mvd_cid', ID);

    expect(hasKeptMvdId()).toBe(true);
  });

  it('is not kept for a value that is not a valid id', () => {
    localStorage.setItem('mvd_cid', 'abc');
    document.cookie = 'mvd_cid=abc; Path=/';

    expect(hasKeptMvdId()).toBe(false);
  });

  it('is not kept when neither place holds one', () => {
    expect(hasKeptMvdId()).toBe(false);
  });

  it('lets the cookie decide when localStorage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked');
    });
    document.cookie = `mvd_cid=${ID}; Path=/`;

    expect(hasKeptMvdId()).toBe(true);
  });
});

describe('forgetting the kept id', () => {
  it('empties the cookie and localStorage', () => {
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    forgetKeptMvdId();

    expect(localStorage.getItem('mvd_cid')).toBeNull();
    expect(document.cookie).not.toContain('mvd_cid');
  });

  it('does not throw when localStorage is blocked, and still empties the cookie', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked');
    });
    document.cookie = `mvd_cid=${ID}; Path=/`;

    expect(() => forgetKeptMvdId()).not.toThrow();
    expect(document.cookie).not.toContain('mvd_cid');
  });
});
