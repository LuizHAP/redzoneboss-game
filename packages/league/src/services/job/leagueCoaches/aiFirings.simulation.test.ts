import type { CoachFiring } from '@endzone/database/schema/coachFirings';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { blackMondayVerdict } from '../../../domains/job/blackMondayRule/blackMondayRule';
import { readFirings } from '../../../repositories/job/coachFiringRows';
import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../testing/accountForTest';
import { BackgroundGameSimulationFacade } from '../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../../career/startCareer';
import { fastForwardWeek } from '../../fastForward/fastForwardWeek/fastForwardWeek';
import type { FastForwardStep } from '../../fastForward/types';

const CAREER_TEAM = 'team-kc';
let firings: CoachFiring[];

beforeAll(async () => {
  const db: Database = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000e3'),
    CAREER_TEAM
  );
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  const steps: FastForwardStep[] = [];
  for (let n = 0; n < 30 && steps.at(-1)?.closed.kind !== 'offseason'; n++) {
    steps.push(await fastForwardWeek(db, career.id, facade));
  }
  firings = await readFirings(db, career.seasonId);
}, 600_000);

describe('the league firing its coaches over a simulated season', () => {
  it('fires some coaches but nowhere near the whole league', () => {
    // SC-001 aims at 3 to 10 on average; one simulated season is noisy.
    expect(firings.length).toBeGreaterThanOrEqual(1);
    expect(firings.length).toBeLessThanOrEqual(12);
  });

  it('stores a reason the rule gives for the stored trust and goal', () => {
    for (const firing of firings) {
      expect(
        blackMondayVerdict({ score: firing.jobScore, owner: firing.owner, goal: firing.goal })
      ).toBe(firing.reason);
    }
  });

  it('never fires the career team', () => {
    expect(firings.map((firing) => firing.teamId)).not.toContain(CAREER_TEAM);
  });
});
