import type { DismissalView, JobOffer } from '@endzone/shared/types/job';

import { hubTeams } from './hubSnapshot';

export function makeJobOffer(overrides: Partial<JobOffer> = {}): JobOffer {
  return {
    id: 'offer-1',
    team: { ...hubTeams.CAR!, conference: 'NFC', division: 'South' },
    strengthRank: 24,
    record: { wins: 6, losses: 11, ties: 0 },
    goal: 'above_500',
    ...overrides,
  };
}

export function makeDismissalView(overrides: Partial<DismissalView> = {}): DismissalView {
  return {
    id: 'dismissal-1',
    team: hubTeams.GB!,
    week: 17,
    reason: 'black_monday',
    record: { wins: 5, losses: 12, ties: 0 },
    goal: 'playoffs',
    trust: { owner: 21, fans: 38, lockerRoom: 33 },
    score: 29,
    offers: [
      makeJobOffer(),
      makeJobOffer({
        id: 'offer-2',
        team: { ...hubTeams.NYJ!, conference: 'AFC', division: 'East' },
        strengthRank: 19,
        record: { wins: 7, losses: 10, ties: 0 },
      }),
    ],
    ...overrides,
  };
}
