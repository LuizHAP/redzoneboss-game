import { describe, expect, it } from 'vitest';

import type { RealRosters } from './buildRealRosters';
import { importReport, SALARY_CAP } from './importReport';
import type { ImportedPlayer } from './types';

const player = (id: string, overrides: Partial<ImportedPlayer>): ImportedPlayer => ({
  id,
  firstName: 'Patrick',
  lastName: 'Mahomes',
  position: 'QB',
  teamId: 'team-kc',
  number: 15,
  age: 31,
  height: 74,
  weight: 225,
  college: 'Texas Tech',
  photoUrl: null,
  experience: 9,
  overallRating: 88,
  salary: SALARY_CAP / 2,
  contractYears: 6,
  status: 'active',
  isStarter: true,
  depthChartPosition: 1,
  ...overrides,
});

describe('importReport', () => {
  it('reports teams, statuses, borrows, starters, payrolls and the stars', () => {
    const result: RealRosters = {
      players: [
        player('mahomes', {}),
        player('backup', {
          firstName: 'Gardner',
          lastName: 'Minshew',
          overallRating: 70,
          salary: SALARY_CAP / 2,
        }),
        player('ir', {
          firstName: 'Rashee',
          lastName: 'Rice',
          position: 'WR',
          status: 'injured_reserve',
        }),
      ],
      borrows: [{ teamId: 'team-kc', playerId: 'g2', from: 'LG', to: 'C' }],
      scores: new Map(),
      depthRanks: new Map([
        ['mahomes', 1],
        ['backup', 2],
        ['ir', null],
      ]),
      sourceDate: new Date('2026-10-12T16:41:36Z'),
    };

    const report = importReport(result);

    expect(report).toContain('Players: 3 on 1 teams, 3 to 3 each');
    expect(report).toContain('By status: active 2, injured_reserve 1');
    expect(report).toContain('Slot borrows: team-kc g2 LG→C');
    expect(report).toContain('Top half: 1 of 1 depth-chart starters (100.0%)');
    expect(report).toContain("Payroll vs the game's cap: team-kc 150%");
    expect(report).toContain('  Patrick Mahomes: QB team-kc 88');
    expect(report).toContain('  Josh Allen: not active');
  });
});
