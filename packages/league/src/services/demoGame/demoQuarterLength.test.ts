import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { beforeAll, describe, expect, it } from 'vitest';

import { baseSeasonId } from './baseSeasonId';
import { buildDemoRosters } from './buildDemoRosters';
import { DemoGameFacade } from './demoGameFacade';
import { DEMO_MAX_SNAPS, DEMO_QUARTER_SNAPS_P99 } from './demoGameLimits';
import { initialDemoSituation } from './initialDemoSituation';

const QUARTERS = 200;
const KC = { id: 'team-kc', name: 'Kansas City', city: 'Kansas City', abbreviation: 'KCY' };
const PHI = { id: 'team-phi', name: 'Philadelphia', city: 'Philadelphia', abbreviation: 'PHL' };

let snapsPerQuarter: number[];

beforeAll(async () => {
  const db = await createTestDatabase();
  const rosters = await buildDemoRosters(db, await baseSeasonId(db), KC, PHI);
  const facade = new DemoGameFacade(JSON.parse(JSON.stringify(rosters)));
  snapsPerQuarter = [];
  for (let n = 0; n < QUARTERS; n++) {
    const gameId = `demo-00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const kicked = await facade.playOpeningKickoff({
      gameId,
      situation: initialDemoSituation(gameId),
      receivingTeam: 'home',
    });
    let { situation, nextSnap } = kicked;
    let snaps = 1;
    for (;;) {
      const answer = await facade.playOneSnap({
        gameId,
        situation,
        playType: 'auto',
        snap: nextSnap,
      });
      snaps++;
      if (answer.gameState.isCompleted) break;
      ({ situation, nextSnap } = answer);
    }
    snapsPerQuarter.push(snaps);
  }
}, 120_000);

const percentile = (sorted: number[], p: number) =>
  sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)]!;

describe('the length of a demo quarter', () => {
  it('stays inside the recorded 99th percentile and the cap', () => {
    const sorted = [...snapsPerQuarter].sort((a, b) => a - b);
    const p99 = percentile(sorted, 0.99);

    expect(DEMO_QUARTER_SNAPS_P99).toBeGreaterThanOrEqual(p99);
    expect(DEMO_MAX_SNAPS).toBeGreaterThanOrEqual(2 * p99);
    expect(DEMO_MAX_SNAPS).toBeGreaterThan(sorted.at(-1)!);
  });
});
