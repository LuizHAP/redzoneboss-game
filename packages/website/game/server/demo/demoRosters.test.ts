import {
  rostersOf,
  applyRosters,
} from '@endzone/league/services/backgroundGameSimulation/liveGameStore/liveRosters';
import { createWorker } from '@endzone/league/services/backgroundGameSimulation/workerUtils';
import { demoRostersSchema } from '@endzone/league/services/demoGame/demoRostersSchema';
import { describe, expect, it } from 'vitest';

import rostersFile from './data/demoRosters.json';
import { demoRosters } from './demoFacade';
import { readDemoTeams } from './demoTeamsData';

const written = (rosters: object) => JSON.parse(JSON.stringify(rosters));

describe('the demo rosters file', () => {
  it('passes the strict rosters schema', () => {
    expect(demoRostersSchema.safeParse(rostersFile).success).toBe(true);
  });

  it('has the keys the live game writes for rosters', () => {
    const worker = createWorker('demo-x', 'team-kc', 'team-phi', 'demo', 1);
    applyRosters(worker, demoRosters);

    expect(Object.keys(rostersFile).sort()).toEqual(Object.keys(written(rostersOf(worker))).sort());
  });

  it('is written back unchanged by a worker filled from it', () => {
    const worker = createWorker('demo-x', 'team-kc', 'team-phi', 'demo', 1);
    applyRosters(worker, demoRosters);

    expect(written(rostersOf(worker))).toEqual(rostersFile);
  });

  it('names the teams the teams file names, by their city-only abbreviations', async () => {
    const { homeTeam, awayTeam } = await readDemoTeams();

    expect([homeTeam.id, awayTeam.id]).toEqual([
      demoRosters.sharedHomeRoster?.teamId,
      demoRosters.sharedAwayRoster?.teamId,
    ]);
    expect([homeTeam.abbreviation, awayTeam.abbreviation]).toEqual(['KCY', 'PHL']);
    expect([demoRosters.homeTeamAbbreviation, demoRosters.awayTeamAbbreviation]).toEqual([
      'KCY',
      'PHL',
    ]);
  });
});
