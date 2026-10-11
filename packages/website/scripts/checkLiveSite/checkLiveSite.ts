import { pathToFileURL } from 'node:url';

import type { CheckLiveSiteOptions, LiveExpectation, LiveResult } from './types';

// /jogar is left out: its answer follows the game's release flag.
const EXPECTATIONS: LiveExpectation[] = [
  { path: '/', expected: 200 },
  { path: '/robots.txt', expected: 200 },
  { path: '/sitemap.xml', expected: 200 },
  { path: '/nao-existe', expected: 404 },
];

const RETRY_DELAY_MS = 5000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  return error.cause instanceof Error ? `${error.message}: ${error.cause.message}` : error.message;
}

async function checkAddress(
  baseUrl: string,
  expectation: LiveExpectation,
  { fetch: fetchAddress = fetch, wait = sleep, attempts = 3 }: CheckLiveSiteOptions
): Promise<LiveResult> {
  let result: LiveResult = { ...expectation, ok: false };
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) await wait(RETRY_DELAY_MS);
    try {
      const response = await fetchAddress(new URL(expectation.path, baseUrl), {
        redirect: 'manual',
      });
      result = {
        ...expectation,
        status: response.status,
        ok: response.status === expectation.expected,
      };
    } catch (error) {
      result = { ...expectation, error: describeError(error), ok: false };
    }
    if (result.ok) break;
  }
  return result;
}

export function checkLiveSite(
  baseUrl: string,
  options: CheckLiveSiteOptions = {}
): Promise<LiveResult[]> {
  return Promise.all(
    EXPECTATIONS.map((expectation) => checkAddress(baseUrl, expectation, options))
  );
}

export function formatResult(result: LiveResult): string {
  if (result.ok) return `ok   ${result.status} ${result.path}`;
  const answer = result.error === undefined ? String(result.status) : 'error';
  const reason = result.error === undefined ? '' : `: ${result.error}`;
  return `FAIL ${answer} ${result.path} (expected ${result.expected})${reason}`;
}

async function main(baseUrl: string | undefined): Promise<number> {
  if (baseUrl === undefined || !/^https?:\/\//.test(baseUrl) || !URL.canParse(baseUrl)) {
    console.error('Usage: node checkLiveSite.ts <base URL>, for example https://redzoneboss.com');
    return 2;
  }
  const results = await checkLiveSite(baseUrl);
  for (const result of results) console.log(formatResult(result));
  return results.every((result) => result.ok) ? 0 : 1;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = await main(process.argv[2]);
}
