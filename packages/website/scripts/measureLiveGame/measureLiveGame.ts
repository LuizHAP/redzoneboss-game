import { resolve } from 'node:path';

import { loadEnvConfig } from '@next/env';

import { readActionAnswer } from './readActionAnswer';
import { readActionIds } from './readActionIds';
import { signInCookies } from './signInCookies';
import type { TimedAnswer } from './types';

const MAX_SNAPS = 600;
const websiteRoot = resolve(__dirname, '../..');

function percentile(sorted: number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!;
}

function actionCaller(siteUrl: string, pagePath: string, cookie: string) {
  return async (actionId: string, input: object): Promise<TimedAnswer> => {
    const started = performance.now();
    const response = await fetch(`${siteUrl}${pagePath}`, {
      method: 'POST',
      headers: {
        Accept: 'text/x-component',
        'Content-Type': 'text/plain;charset=UTF-8',
        'Next-Action': actionId,
        Origin: siteUrl,
        Cookie: cookie,
      },
      body: JSON.stringify([input]),
    });
    const body = await response.text();
    const ms = performance.now() - started;
    const answer = readActionAnswer(body);
    if (!response.ok || !answer.ok) {
      throw new Error(`${response.status} ${answer.error ?? ''} ${answer.message ?? ''}`);
    }
    return { ms, answer };
  };
}

async function main(): Promise<void> {
  const [gameId, siteUrl = 'http://localhost:3000'] = process.argv.slice(2);
  if (gameId === undefined) throw new Error('Usage: measure:live-game <gameId> [siteUrl]');
  loadEnvConfig(resolve(websiteRoot, '../..'), true);
  const { LOCAL_ACCOUNT_EMAIL: email, LOCAL_ACCOUNT_PASSWORD: password } = process.env;
  if (email === undefined || email === '' || password === undefined || password === '') {
    throw new Error('Set LOCAL_ACCOUNT_EMAIL and LOCAL_ACCOUNT_PASSWORD in .env.development.local');
  }

  const cookie = await signInCookies(email, password);
  const pagePath = `/play/game/${gameId}`;
  const page = await fetch(`${siteUrl}${pagePath}`, { headers: { Cookie: cookie } });
  if (page.status !== 200) throw new Error(`${pagePath} answered ${page.status}`);
  const ids = readActionIds(
    resolve(websiteRoot, '.next/dev/server/server-reference-manifest.json')
  );
  const call = actionCaller(siteUrl, pagePath, cookie);

  const kickoff = await call(ids.kickoff, { gameId, receivingTeam: 'home', snap: 0 });
  let snap = kickoff.answer.data!.nextSnap!;
  const snaps: number[] = [];
  for (let n = 0; n < MAX_SNAPS; n++) {
    const { ms, answer } = await call(ids.playSnap, { gameId, playType: 'auto', snap });
    snaps.push(ms);
    snap = answer.data!.nextSnap!;
    if (answer.data!.gameState?.isCompleted === true) break;
  }
  const finish = await call(ids.finishGame, { gameId });

  const sorted = [...snaps].sort((a, b) => a - b);
  const round = (ms: number) => Math.round(ms);
  const report = {
    kickoffWithWeekDecisionMs: round(kickoff.ms),
    snaps: snaps.length,
    medianMs: round(percentile(sorted, 50)),
    p95Ms: round(percentile(sorted, 95)),
    maxMs: round(sorted.at(-1)!),
    underOneSecond: `${snaps.filter((ms) => ms < 1000).length}/${snaps.length}`,
    finishMs: round(finish.ms),
  };
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
