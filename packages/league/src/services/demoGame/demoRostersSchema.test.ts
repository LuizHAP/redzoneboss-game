import { describe, expect, it } from 'vitest';

import { baseSeasonId } from './baseSeasonId';
import { demoRostersSchema } from './demoRostersSchema';
import { initTestDatabase } from '../../testing/testDatabase';
import { rostersOf } from '../backgroundGameSimulation/liveGameStore/liveRosters';
import { assignRosters } from '../backgroundGameSimulation/weekRosters/assignRosters';
import { loadWeekRosters } from '../backgroundGameSimulation/weekRosters/weekRosters';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

async function filledWorker() {
  const db = await initTestDatabase();
  const seasonId = await baseSeasonId(db);
  const worker = createWorker('demo-x', 'team-kc', 'team-phi', seasonId, 1);
  assignRosters(worker, await loadWeekRosters(db, seasonId, ['team-kc', 'team-phi']));
  return worker;
}

describe('demoRostersSchema', () => {
  it('accepts the rosters of a worker filled the way a game fills them', async () => {
    const rosters = JSON.parse(JSON.stringify(rostersOf(await filledWorker())));

    expect(demoRostersSchema.safeParse(rosters).success).toBe(true);
  });

  it('refuses a key it does not know', async () => {
    const rosters = JSON.parse(JSON.stringify(rostersOf(await filledWorker())));

    expect(demoRostersSchema.safeParse({ ...rosters, extra: 1 }).success).toBe(false);
  });

  it('has the keys rostersOf writes', () => {
    const worker = createWorker('x', 'a', 'b', 's', 1);

    expect(Object.keys(demoRostersSchema.shape).sort()).toEqual(
      Object.keys(rostersOf(worker)).sort()
    );
  });
});
