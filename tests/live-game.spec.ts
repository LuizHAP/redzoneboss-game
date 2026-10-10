/**
 * Live-game E2E — the heart of the validation.
 *
 * 1) UI: the live-game page renders the broadcast for a real game.
 * 2) Engine: drive the SAME unified engine used everywhere (executeLivePlay)
 *    over the REAL HTTP API and assert every returned state obeys the game-rule
 *    specs — down & distance (GR-DOWNS), field position (GR-FIELD), clock
 *    (GR-CLOCK), scoring (GR-SCORE) and completion (GR-ENGINE-0).
 */
import { test, expect, type APIRequestContext } from '@playwright/test';

import { API_BASE, findOrCreateGameId, loginWithTeam } from './helpers';

type GameState = {
  homeScore: number;
  awayScore: number;
  quarter: number;
  down: number;
  distance: number;
  yardLine: number;
  possession: 'home' | 'away';
  isCompleted: boolean;
};

/** Mirrors the frontend: run/pass on downs 1-3; a tactical choice on 4th. */
function chooseCall(s: GameState, i: number): { playType: string; tacticalDecision?: string } {
  if (s.down === 4) {
    if (s.yardLine >= 65) return { playType: 'field_goal', tacticalDecision: 'field_goal' };
    if (s.yardLine <= 55) return { playType: 'punt', tacticalDecision: 'punt' };
    return { playType: 'pass', tacticalDecision: 'go_for_it' };
  }
  return { playType: i % 2 === 0 ? 'pass' : 'run' };
}

async function playOnce(
  request: APIRequestContext,
  gameId: string,
  body: { playType: string; tacticalDecision?: string }
) {
  return request.post(`${API_BASE}/simulation/game/${gameId}/play`, { data: body });
}

test.describe('Live game', () => {
  test('the live-game page renders the broadcast', async ({ page, request }) => {
    await loginWithTeam(page, request);
    const gameId = await findOrCreateGameId(request);
    expect(gameId, 'a playable game should exist or be creatable').toBeTruthy();

    await page.goto(`/jogar/game/${gameId}`);
    await expect(page.getByTestId('live-game-broadcast')).toBeVisible({ timeout: 20000 });
  });

  test('driving the unified engine keeps every state within the rules', async ({ request }) => {
    const gameId = await findOrCreateGameId(request);
    expect(gameId).toBeTruthy();

    // Fresh game so the run is deterministic from kickoff.
    await request.post(`${API_BASE}/schedule/game/${gameId}/reset`, { data: {} });

    let current: GameState = {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      down: 1,
      distance: 10,
      yardLine: 25,
      possession: 'home',
      isCompleted: false,
    };
    let prevHome = 0;
    let prevAway = 0;
    let plays = 0;
    let completed = false;

    for (let i = 0; i < 250; i++) {
      const res = await playOnce(request, gameId!, chooseCall(current, i));
      if (res.status() === 400) {
        // Engine signals end-of-game with a 400 { isGameOver: true }.
        const body = await res.json();
        expect(body.isGameOver, `unexpected 400: ${JSON.stringify(body)}`).toBeTruthy();
        completed = true;
        break;
      }
      expect(res.ok(), `play failed: ${res.status()}`).toBeTruthy();
      const { data } = await res.json();
      current = data.gameState as GameState;
      plays++;

      // [GR-DOWNS] legal down & distance
      expect(current.down).toBeGreaterThanOrEqual(1);
      expect(current.down).toBeLessThanOrEqual(4);
      expect(current.distance).toBeGreaterThanOrEqual(0);
      // [GR-FIELD] own-relative field position on the field
      expect(current.yardLine).toBeGreaterThanOrEqual(0);
      expect(current.yardLine).toBeLessThanOrEqual(100);
      // [GR-CLOCK] regulation + one overtime period
      expect(current.quarter).toBeGreaterThanOrEqual(1);
      expect(current.quarter).toBeLessThanOrEqual(5);
      expect(['home', 'away']).toContain(current.possession);
      // [GR-SCORE] scores only ever go up, and are possible football scores
      expect(current.homeScore).toBeGreaterThanOrEqual(prevHome);
      expect(current.awayScore).toBeGreaterThanOrEqual(prevAway);
      expect(current.homeScore).not.toBe(1);
      expect(current.awayScore).not.toBe(1);
      prevHome = current.homeScore;
      prevAway = current.awayScore;

      if (current.isCompleted) {
        completed = true;
        break;
      }
    }

    // [GR-ENGINE-0] the drive actually progressed and reached a real ending.
    expect(plays).toBeGreaterThan(10);
    expect(completed).toBeTruthy();
  });
});
