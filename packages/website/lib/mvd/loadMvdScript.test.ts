// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadMvdScript } from './loadMvdScript';

const KEY = 'pk_test_local_000000000000';
const SRC = 'https://mamaevireidev.com.br/conv.js';

function scripts() {
  return Array.from(document.head.querySelectorAll('script'));
}

afterEach(() => {
  vi.restoreAllMocks();
  document.head.innerHTML = '';
});

describe('the plain mamãe virei dev tag', () => {
  it('adds one async script with the key and no event', () => {
    loadMvdScript({ key: KEY });

    const [script, ...rest] = scripts();
    expect(rest).toHaveLength(0);
    if (script === undefined) throw new Error('no script was added');
    expect(script.getAttribute('src')).toBe(SRC);
    expect(script.async).toBe(true);
    expect(script.getAttribute('data-k')).toBe(KEY);
    expect(script.hasAttribute('data-evento')).toBe(false);
  });

  it('adds it once when called twice', () => {
    loadMvdScript({ key: KEY });
    loadMvdScript({ key: KEY });

    expect(scripts()).toHaveLength(1);
  });
});

describe('the conversion tag', () => {
  it('carries the event and no value', () => {
    loadMvdScript({ key: KEY, event: 'cadastro' });

    const script = scripts()[0]!;
    expect(script.getAttribute('data-evento')).toBe('cadastro');
    expect(script.getAttribute('data-k')).toBe(KEY);
    expect(script.hasAttribute('data-valor')).toBe(false);
  });

  it('is added although the plain tag is already in the page', () => {
    loadMvdScript({ key: KEY });
    loadMvdScript({ key: KEY, event: 'cadastro' });

    expect(scripts().map((script) => script.hasAttribute('data-evento'))).toEqual([false, true]);
  });

  it('is added once when called twice', () => {
    loadMvdScript({ key: KEY, event: 'cadastro' });
    loadMvdScript({ key: KEY, event: 'cadastro' });

    expect(scripts()).toHaveLength(1);
  });

  it('runs onLoad after the script loads, and not after it fails', () => {
    const onLoad = vi.fn();
    loadMvdScript({ key: KEY, event: 'cadastro', onLoad });
    const script = scripts()[0]!;

    script.dispatchEvent(new Event('error'));
    expect(onLoad).not.toHaveBeenCalled();

    script.dispatchEvent(new Event('load'));
    expect(onLoad).toHaveBeenCalledTimes(1);
  });
});

describe('a blocked script', () => {
  it('throws nothing, adds no second tag and never retries', () => {
    vi.useFakeTimers();
    try {
      const onLoad = vi.fn();
      const append = vi.spyOn(document.head, 'appendChild');
      loadMvdScript({ key: KEY, event: 'cadastro', onLoad });
      const script = scripts()[0]!;

      expect(() => script.dispatchEvent(new Event('error'))).not.toThrow();
      vi.advanceTimersByTime(60_000);

      expect(scripts()).toHaveLength(1);
      expect(append).toHaveBeenCalledTimes(1);
      expect(onLoad).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
