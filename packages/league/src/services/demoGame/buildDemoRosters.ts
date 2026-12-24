import type { Database } from '@endzone/database/types';

import type { DemoSide } from './types';
import { rostersOf } from '../backgroundGameSimulation/liveGameStore/liveRosters';
import type { LiveRosters } from '../backgroundGameSimulation/liveGameStore/types';
import { assignRosters } from '../backgroundGameSimulation/weekRosters/assignRosters';
import { loadWeekRosters } from '../backgroundGameSimulation/weekRosters/weekRosters';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

export async function buildDemoRosters(
  db: Database,
  seasonId: string,
  home: DemoSide,
  away: DemoSide
): Promise<LiveRosters> {
  const rosters = await loadWeekRosters(db, seasonId, [home.id, away.id]);
  for (const side of [home, away]) {
    const team = rosters.teams.get(side.id);
    if (team === undefined) throw new Error(`Team not found: ${side.id}`);
    const { name, city, abbreviation } = side;
    rosters.teams.set(side.id, { ...team, name, city, abbreviation, logoUrl: null });
  }
  const worker = createWorker('demo-rosters', home.id, away.id, seasonId, 1);
  assignRosters(worker, rosters);
  return { ...rostersOf(worker), calibration: undefined };
}
