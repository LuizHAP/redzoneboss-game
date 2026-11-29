import type { EmployedOfferView } from '@endzone/shared/types/job';

import { hubTeams } from './hubSnapshot';

export function makeEmployedOffer(overrides: Partial<EmployedOfferView> = {}): EmployedOfferView {
  return {
    id: 'offer-1',
    team: { ...hubTeams.CAR!, conference: 'NFC', division: 'South' },
    strengthRank: 9,
    record: { wins: 4, losses: 13, ties: 0 },
    goal: 'playoffs',
    status: 'waiting',
    currentTeam: hubTeams.GB!,
    ...overrides,
  };
}
