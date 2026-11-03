import type { HubStandingRow } from '@endzone/shared/types/hub';

import type { DivisionTableInput } from './types';
import { winPercentage } from '../../standings/winPercentage';
import { toHubTeamSummary } from '../toHubGame/toHubTeamSummary';

/** Numbers the server's division standings, already in the playoff seeds' order. */
export function buildDivisionTable(standings: DivisionTableInput[]): HubStandingRow[] {
  return standings.map((s, index) => ({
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
