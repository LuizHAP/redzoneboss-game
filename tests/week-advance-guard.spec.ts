/**
 * [GR-WEEK-1] E2E — advancing the week is blocked (409) through the real API
 * while a week's game is still in progress, and allowed once it is not.
 */
import { test, expect, type APIRequestContext } from '@playwright/test';

import { API_BASE } from './helpers';

async function json(res: { json: () => Promise<unknown> }) {
  return (await res.json()) as any;
}

async function freshSeasonWithGame(
  request: APIRequestContext
): Promise<{ seasonId: string; gameId: string }> {
  const year = 4000 + Math.floor(Math.random() * 100000);
  const create = await request.post(`${API_BASE}/schedule/season`, {
    data: { name: `Guard ${year}`, year },
  });
  const cb = await json(create);
  const seasonId = cb?.data?.season?.id ?? cb?.data?.id ?? cb?.id;
  expect(seasonId).toBeTruthy();
  await request.post(`${API_BASE}/schedule/generate`, { data: { seasonId } });

  // Scope to THIS season (the endpoint defaults to the current season otherwise).
  const wk = await request.get(`${API_BASE}/schedule/week/1?seasonId=${seasonId}`);
  const body = await json(wk);
  const list = body?.data?.games ?? body?.data ?? body?.games ?? [];
  const gameId = list[0]?.id;
  expect(gameId, 'a week-1 game exists for this season').toBeTruthy();
  return { seasonId, gameId };
}

test('cannot advance the week while a game is in progress', async ({ request }) => {
  const { seasonId, gameId } = await freshSeasonWithGame(request);

  // Start the game with a single live play → status becomes 'in_progress'.
  const play = await request.post(`${API_BASE}/simulation/game/${gameId}/play`, {
    data: { playType: 'run' },
  });
  expect(play.ok(), `first play: ${play.status()}`).toBeTruthy();

  // Advancing must be blocked with 409.
  const blocked = await request.post(`${API_BASE}/schedule/advance-week`, {
    data: { seasonId },
  });
  expect(blocked.status(), 'advance blocked while in progress').toBe(409);
  const blockedBody = await json(blocked);
  expect(JSON.stringify(blockedBody)).toMatch(/in progress/i);

  // Finish the game so nothing is in progress anymore.
  await request.post(`${API_BASE}/simulation/game/${gameId}/finish`, { data: {} });

  // Now advancing is no longer blocked by the guard.
  const allowed = await request.post(`${API_BASE}/schedule/advance-week`, {
    data: { seasonId },
  });
  expect(allowed.status(), 'advance allowed once no game in progress').not.toBe(409);
});
