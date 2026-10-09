import type { HubStandingRow } from '@endzone/shared/types/hub';
import { divisionOrder } from '@endzone/shared/utils/divisionOrder/divisionOrder';

import type { DivisionTableInput } from './types';

import { toHubTeamSummary } from '@/domains/hub/toHubGame/toHubTeamSummary';
import { winPercentage } from '@/domains/standings/winPercentage';

/** Re-sorts the server's division standings into the Standings screen's order. */
export function buildDivisionTable(standings: DivisionTableInput[]): HubStandingRow[] {
  return [...standings].sort(divisionOrder).map((s, index) => ({
    team: toHubTeamSummary(s.team),
    wins: s.wins,
    losses: s.losses,
    ties: s.ties,
    pointsFor: s.pointsFor,
    pointsAgainst: s.pointsAgainst,
    winPercentage: winPercentage(s.wins, s.losses, s.ties),
    pointDifferential: s.pointsFor - s.pointsAgainst,
    position: index + 1,
  }));
}
