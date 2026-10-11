import { describe, expect, it, vi } from 'vitest';

import { checkLiveSite, formatResult } from './checkLiveSite';

type Answer = number | Error;

const RIGHT_ANSWERS: Record<string, Answer[]> = {
  '/': [200],
  '/robots.txt': [200],
  '/sitemap.xml': [200],
  '/nao-existe': [404],
};

function fakeFetch(answers: Record<string, Answer[]>) {
  const calls: { path: string; redirect: RequestRedirect | undefined }[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    calls.push({ path: url.pathname, redirect: init?.redirect });
    const queue = answers[url.pathname] ?? [];
    const answer = queue.length > 1 ? queue.shift() : queue[0];
    if (answer === undefined) throw new Error(`unexpected request to ${url.pathname}`);
    if (answer instanceof Error) throw answer;
    return new Response(null, { status: answer });
  };
  return { fetch: fetch as typeof globalThis.fetch, calls };
}

function run(answers: Record<string, Answer[]>) {
  const fake = fakeFetch(answers);
  const wait = vi.fn(async () => undefined);
  return checkLiveSite('https://redzoneboss.com', { fetch: fake.fetch, wait }).then((results) => ({
    results,
    calls: fake.calls,
    wait,
  }));
}

function resultFor(results: Awaited<ReturnType<typeof checkLiveSite>>, path: string) {
  return results.find((result) => result.path === path);
}

describe('checkLiveSite', () => {
  it('passes when the four addresses give the right answers, and requests nothing else', async () => {
    const { results, calls } = await run({ ...RIGHT_ANSWERS });

    expect(results.every((result) => result.ok)).toBe(true);
    expect(calls.map((call) => call.path).sort()).toEqual(
      ['/', '/nao-existe', '/robots.txt', '/sitemap.xml'].sort()
    );
    expect(calls.some((call) => call.path.startsWith('/jogar'))).toBe(false);
  });

  it('fails an address that answers 200 where a 404 is expected, and keeps the others', async () => {
    const { results } = await run({ ...RIGHT_ANSWERS, '/nao-existe': [200] });

    expect(resultFor(results, '/nao-existe')).toMatchObject({ ok: false, status: 200 });
    expect(results.filter((result) => result.ok).map((result) => result.path)).toEqual([
      '/',
      '/robots.txt',
      '/sitemap.xml',
    ]);
  });

  it('fails a redirect instead of following it', async () => {
    const { results, calls } = await run({ ...RIGHT_ANSWERS, '/': [308] });

    expect(resultFor(results, '/')).toMatchObject({ ok: false, status: 308 });
    expect(calls.every((call) => call.redirect === 'manual')).toBe(true);
  });

  it('fails an address that never connects, after three attempts', async () => {
    const { results, calls } = await run({
      ...RIGHT_ANSWERS,
      '/sitemap.xml': [new Error('fetch failed')],
    });

    expect(resultFor(results, '/sitemap.xml')).toMatchObject({ ok: false, error: 'fetch failed' });
    expect(calls.filter((call) => call.path === '/sitemap.xml')).toHaveLength(3);
  });

  it('passes an address that recovers on a retry, five seconds later', async () => {
    const { results, calls, wait } = await run({ ...RIGHT_ANSWERS, '/robots.txt': [503, 200] });

    expect(resultFor(results, '/robots.txt')).toMatchObject({ ok: true, status: 200 });
    expect(calls.filter((call) => call.path === '/robots.txt')).toHaveLength(2);
    expect(wait).toHaveBeenCalledExactlyOnceWith(5000);
  });
});

describe('formatResult', () => {
  it('prints one line per address in the contract format', () => {
    expect(formatResult({ path: '/robots.txt', expected: 200, status: 200, ok: true })).toBe(
      'ok   200 /robots.txt'
    );
    expect(formatResult({ path: '/robots.txt', expected: 200, status: 308, ok: false })).toBe(
      'FAIL 308 /robots.txt (expected 200)'
    );
    expect(
      formatResult({ path: '/sitemap.xml', expected: 200, error: 'fetch failed', ok: false })
    ).toBe('FAIL error /sitemap.xml (expected 200): fetch failed');
  });
});
