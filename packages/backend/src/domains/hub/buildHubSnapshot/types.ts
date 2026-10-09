import type { HubSeason, HubTeam } from '@endzone/shared/types/hub';

import type { DivisionTableInput } from '@/domains/hub/buildDivisionTable/types';
import type { LineupPlayer } from '@/domains/hub/lineupStrength/types';
import type { RosterPlayer } from '@/domains/hub/summarizeRoster/types';
import type { HubGameRow, HubTeamRow } from '@/domains/hub/toHubGame/types';

export type HubPlayer = RosterPlayer & LineupPlayer;

export interface TeamStatsRow {
  teamId: string;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}

export interface HubSnapshotInput {
  team: HubTeam;
  season: Omit<HubSeason, 'currentWeek'> | null;
  teamsById: Map<string, HubTeamRow>;
  seasonGames: HubGameRow[];
  teamStats: TeamStatsRow[];
  divisionStandings: DivisionTableInput[];
  players: HubPlayer[];
  opponentPlayers: LineupPlayer[];
  salaryCap: number;
}
