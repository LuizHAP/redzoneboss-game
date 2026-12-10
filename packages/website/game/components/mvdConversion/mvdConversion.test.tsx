// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MvdConversion } from './mvdConversion';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const KEY = 'pk_test_local_000000000000';
const ID = 'AbCd1234EfGh5678';

function scripts() {
  return Array.from(document.head.querySelectorAll('script'));
}

function conversionScripts() {
  return scripts().filter((script) => script.getAttribute('data-evento') === 'cadastro');
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', KEY);
  vi.mocked(trackEvent).mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  document.head.innerHTML = '';
  localStorage.clear();
  document.cookie = 'mvd_cid=; Path=/; Max-Age=0';
  window.history.replaceState(null, '', '/');
});

describe('telling mamãe virei dev about a new account', () => {
  it('loads the conversion tag for an id kept in the cookie', () => {
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdConversion />);

    expect(conversionScripts()).toHaveLength(1);
  });

  it('loads the conversion tag for an id kept in localStorage alone', () => {
    localStorage.setItem('mvd_cid', ID);

    render(<MvdConversion />);

    expect(conversionScripts()).toHaveLength(1);
  });

  it('loads the conversion tag for an id in the address when none is kept', () => {
    window.history.replaceState(null, '', `/play/dashboard?mvd_cid=${ID}`);

    render(<MvdConversion />);

    expect(conversionScripts()).toHaveLength(1);
  });

  it('adds nothing, and writes nothing, when no id is kept or in the address', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const cookie = vi.spyOn(document, 'cookie', 'set');

    render(<MvdConversion />);

    expect(scripts()).toHaveLength(0);
    expect(getItem).toHaveBeenCalledTimes(1);
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(cookie).not.toHaveBeenCalled();
  });

  it('adds nothing while the key is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdConversion />);

    expect(scripts()).toHaveLength(0);
  });

  it('loads the conversion tag although the plain tag already ran', () => {
    const plain = document.createElement('script');
    plain.src = 'https://mamaevireidev.com.br/conv.js';
    document.head.appendChild(plain);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdConversion />);

    expect(conversionScripts()).toHaveLength(1);
  });

  it('keeps the id and sends nothing until the script loads', () => {
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdConversion />);

    expect(localStorage.getItem('mvd_cid')).toBe(ID);
    expect(document.cookie).toContain('mvd_cid');
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('forgets the id and sends the event once the script loads', () => {
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;
    render(<MvdConversion />);

    conversionScripts()[0]!.dispatchEvent(new Event('load'));

    expect(localStorage.getItem('mvd_cid')).toBeNull();
    expect(document.cookie).not.toContain('mvd_cid');
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('mvd_conversion_sent');
  });

  it('keeps the id and sends nothing when the script fails', () => {
    localStorage.setItem('mvd_cid', ID);
    render(<MvdConversion />);

    conversionScripts()[0]!.dispatchEvent(new Event('error'));

    expect(localStorage.getItem('mvd_cid')).toBe(ID);
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('adds one tag inside StrictMode', () => {
    localStorage.setItem('mvd_cid', ID);

    render(
      <StrictMode>
        <MvdConversion />
      </StrictMode>
    );

    expect(conversionScripts()).toHaveLength(1);
  });

  it('adds none when it mounts again after the conversion was sent', () => {
    localStorage.setItem('mvd_cid', ID);
    const first = render(<MvdConversion />);
    conversionScripts()[0]!.dispatchEvent(new Event('load'));
    first.unmount();
    document.head.innerHTML = '';

    render(<MvdConversion />);

    expect(scripts()).toHaveLength(0);
  });

  it('adds none for an id back in the address after the conversion was sent', () => {
    localStorage.setItem('mvd_cid', ID);
    const first = render(<MvdConversion />);
    conversionScripts()[0]!.dispatchEvent(new Event('load'));
    first.unmount();
    document.head.innerHTML = '';
    window.history.replaceState(null, '', `/play/dashboard?mvd_cid=${ID}`);

    render(<MvdConversion />);

    expect(scripts()).toHaveLength(0);
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it('adds none and forgets an id kept again after the conversion was sent', () => {
    localStorage.setItem('mvd_cid', ID);
    const first = render(<MvdConversion />);
    conversionScripts()[0]!.dispatchEvent(new Event('load'));
    first.unmount();
    document.head.innerHTML = '';
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdConversion />);

    expect(scripts()).toHaveLength(0);
    expect(localStorage.getItem('mvd_cid')).toBeNull();
    expect(document.cookie).not.toContain('mvd_cid');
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

    render(<MvdConversion />);

    expect(scripts()).toHaveLength(0);
    expect(localStorage.getItem('mvd_cid')).toBeNull();
    expect(document.cookie).not.toContain('mvd_cid');
  });

  it('removes nothing while the key is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');
    localStorage.setItem('mvd_cid', ID);
    document.cookie = `mvd_cid=${ID}; Path=/`;

    render(<MvdConversion />);

    expect(localStorage.getItem('mvd_cid')).toBe(ID);
    expect(document.cookie).toContain('mvd_cid');
  });
});

describe('a blocked script', () => {
  it('changes nothing for the player and is not retried', () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem('mvd_cid', ID);
      const append = vi.spyOn(document.head, 'appendChild');
      render(<MvdConversion />);

      conversionScripts()[0]!.dispatchEvent(new Event('error'));
      vi.advanceTimersByTime(60_000);

      expect(conversionScripts()).toHaveLength(1);
      expect(append).toHaveBeenCalledTimes(1);
      expect(trackEvent).not.toHaveBeenCalled();
      expect(localStorage.getItem('mvd_cid')).toBe(ID);
    } finally {
      vi.useRealTimers();
    }
  });
});
