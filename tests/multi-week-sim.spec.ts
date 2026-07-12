/**
 * Multi-week simulation validation — drives the REAL system API to simulate
 * several weeks on a fresh season and verifies standings are internally
 * consistent and every game produces a possible football score.
 *
 * Standings only reflect results after `recalculate-stats` (or advance-week), so
 * this triggers a recalc before asserting. Player stats ARE persisted by the sim
 * path (fixed), so the leaders must show real yardage.
 *
 * Run repeatedly to hunt edge cases:
 *   npx playwright test multi-week-sim --repeat-each=5
 */
import { test, expect, type APIRequestContext } from '@playwright/test';

import { API_BASE } from './helpers';

const WEEKS = 4;

async function json(res: { json: () => Promise<unknown> }) {
  return (await res.json()) as any;
}

function flattenStandings(standings: any): Array<any> {
  const rows: any[] = [];
  for (const conf of Object.values(standings ?? {})) {
    for (const div of Object.values(conf as Record<string, any[]>)) {
      rows.push(...(div as any[]));
    }
  }
  return rows;
}

test('simulate several weeks and validate standings consistency', async ({ request }) => {
  const year = 5000 + Math.floor(Math.random() * 100000);
  const create = await request.post(`${API_BASE}/schedule/season`, {
    data: { name: `SimVal ${year}`, year },
  });
  const cb = await json(create);
  const seasonId = cb?.data?.season?.id ?? cb?.data?.id ?? cb?.id;
  expect(seasonId, 'season id').toBeTruthy();
  await request.post(`${API_BASE}/schedule/generate`, { data: { seasonId } });

  let simulated = 0;
  for (let week = 1; week <= WEEKS; week++) {
    const sim = await request.post(`${API_BASE}/simulation/week`, { data: { seasonId, week } });
    expect(sim.ok(), `simulate week ${week}`).toBeTruthy();
    const results = (await json(sim))?.data?.results ?? [];
    expect(results.length, `week ${week} produced games`).toBeGreaterThan(0);
    for (const g of results) {
      // [GR-SCORE] every final score is a possible football score.
      expect(g.finalScore.home).toBeGreaterThanOrEqual(0);
      expect(g.finalScore.away).toBeGreaterThanOrEqual(0);
      expect(g.finalScore.home).not.toBe(1);
      expect(g.finalScore.away).not.toBe(1);
    }
    simulated += results.length;
  }
  expect(simulated).toBeGreaterThan(0);

  // Standings update IMMEDIATELY after simulation (no recalc needed).
  const immediate = flattenStandings(
    (await json(await request.get(`${API_BASE}/standings?seasonId=${seasonId}`)))?.data?.standings
  );
  const immediateWins = immediate.reduce((a, t) => a + (t.wins ?? 0), 0);
  const immediateLosses = immediate.reduce((a, t) => a + (t.losses ?? 0), 0);
  expect(immediateWins, 'standings update right after sim').toBeGreaterThan(0);
  expect(immediateWins, 'immediate wins == losses').toBe(immediateLosses);

  // A recalc must be idempotent (reset + recompute yields the same totals).
  const recalc = await request.post(`${API_BASE}/simulation/recalculate-stats`, {
    data: { seasonId },
  });
  expect(recalc.ok()).toBeTruthy();

  const standingsRes = await request.get(`${API_BASE}/standings?seasonId=${seasonId}`);
  const rows = flattenStandings((await json(standingsRes))?.data?.standings);
  expect(
    rows.reduce((a, t) => a + (t.wins ?? 0), 0),
    'recalc is idempotent'
  ).toBe(immediateWins);
  expect(rows.length, 'all 32 teams present').toBe(32);

  let wins = 0;
  let losses = 0;
  let ties = 0;
  let pointsFor = 0;
  let pointsAgainst = 0;
  for (const t of rows) {
    const w = t.wins ?? 0;
    const l = t.losses ?? 0;
    const ti = t.ties ?? 0;
    expect(w).toBeGreaterThanOrEqual(0);
    expect(l).toBeGreaterThanOrEqual(0);
    expect(w + l + ti, `${t.abbreviation} plays <= 1 game/week`).toBeLessThanOrEqual(WEEKS);
    wins += w;
    losses += l;
    ties += ti;
    pointsFor += t.pointsFor ?? 0;
    pointsAgainst += t.pointsAgainst ?? 0;
  }

  // League invariants: every win is a loss elsewhere; points scored == points
  // allowed league-wide; total game-results are 2 per game and non-trivial.
  expect(wins, 'league wins == losses').toBe(losses);
  expect(pointsFor, 'league pointsFor == pointsAgainst').toBe(pointsAgainst);
  const totalResults = wins + losses + ties;
  expect(totalResults % 2, 'even total results').toBe(0);
  expect(totalResults).toBeGreaterThan(0);
  expect(totalResults).toBeLessThanOrEqual(2 * 16 * WEEKS);
  expect(pointsFor, 'real points were scored').toBeGreaterThan(0);

  // [GR-STATS-1] Player leaders must be REAL: a top passer with actual identity,
  // games played and yardage after several simulated weeks.
  const leaders =
    (await json(await request.get(`${API_BASE}/player-stats/leaders/${seasonId}`)))?.data ?? {};
  const passing = leaders.passingYards ?? [];
  const rushing = leaders.rushingYards ?? [];
  expect(passing.length, 'has passing leaders').toBeGreaterThan(0);
  expect(rushing.length, 'has rushing leaders').toBeGreaterThan(0);

  const topPasser = passing[0];
  expect(topPasser.playerId ?? topPasser.id, 'leader has a player id').toBeTruthy();
  expect(topPasser.gamesPlayed ?? 0, 'leader has games played').toBeGreaterThan(0);
  expect(
    topPasser.passingYards ?? topPasser.value ?? 0,
    'leader has passing yards'
  ).toBeGreaterThan(0);

  const topRusher = rushing[0];
  expect(topRusher.rushingYards ?? topRusher.value ?? 0, 'top rusher has yards').toBeGreaterThan(0);

  // Leaders are sorted descending by the stat.
  const passYds = passing.map((p: any) => p.passingYards ?? p.value ?? 0);
  const sorted = [...passYds].sort((a, b) => b - a);
  expect(passYds).toEqual(sorted);
});
