import type { JobFactor, JobHistoryRow, JobPage, JobStanding } from '@endzone/shared/types/job';

export function makeJobFactor(overrides: Partial<JobFactor> = {}): JobFactor {
  return {
    week: 8,
    meter: 'fans',
    delta: 4,
    code: 'home_win',
    opponent: 'KC',
    ...overrides,
  };
}

export function makeJobStanding(overrides: Partial<JobStanding> = {}): JobStanding {
  return {
    owner: 73,
    fans: 77,
    lockerRoom: 65,
    score: 72,
    status: 'secure',
    goal: 'playoffs',
    goalPosition: 'ahead',
    wins: 6,
    expectedWins: 4.3,
    deltas: { owner: 3, fans: 4, lockerRoom: 0 },
    factors: [
      makeJobFactor(),
      makeJobFactor({ meter: 'owner', delta: 3, code: 'ahead_of_goal', opponent: null }),
      makeJobFactor({ week: 5, meter: 'owner', delta: -2, code: 'road_loss', opponent: 'LAR' }),
    ],
    ...overrides,
  };
}

export function makeJobHistoryRow(overrides: Partial<JobHistoryRow> = {}): JobHistoryRow {
  return {
    week: 1,
    game: 'W 27-20 at CHI',
    deltas: { owner: 4, fans: 3, lockerRoom: 3 },
    trust: { owner: 64, fans: 63, lockerRoom: 63 },
    score: 64,
    factors: [makeJobFactor({ week: 1, meter: 'owner', code: 'road_win', opponent: 'CHI' })],
    ...overrides,
  };
}

export function makeJobPage(overrides: Partial<JobPage> = {}): JobPage {
  return {
    standing: makeJobStanding(),
    strengthRank: 11,
    history: [
      makeJobHistoryRow(),
      makeJobHistoryRow({
        week: 2,
        game: 'L 17-24 vs DET',
        deltas: { owner: -2, fans: -1, lockerRoom: -3 },
        trust: { owner: 62, fans: 62, lockerRoom: 60 },
        factors: [
          makeJobFactor({ week: 2, meter: 'owner', delta: -2, code: 'home_loss', opponent: 'DET' }),
        ],
      }),
    ],
    ...overrides,
  };
}
