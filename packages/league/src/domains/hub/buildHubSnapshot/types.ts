import type { DraftBlockData } from '@endzone/shared/types/draft';
import type { HubSeason, HubTeam } from '@endzone/shared/types/hub';
import type { JobStanding } from '@endzone/shared/types/job';
import type { MarketBlock } from '@endzone/shared/types/market';
import type { HubNewsItem } from '@endzone/shared/types/news';
import type { PressView } from '@endzone/shared/types/press';
import type { RenewalsBlock } from '@endzone/shared/types/renewal';
import type { PlayoffFinish } from '@endzone/shared/types/season';
import type { TradeProposalsBlock } from '@endzone/shared/types/trade';

import type { DivisionTableInput } from '../buildDivisionTable/types';
import type { OffseasonRow } from '../buildOffseasonSummary/types';
import type { LineupPlayer } from '../lineupStrength/types';
import type { RosterPlayer } from '../summarizeRoster/types';
import type { HubGameRow, HubLeagueTeam } from '../toHubGame/types';

export type HubPlayer = RosterPlayer & LineupPlayer;

export interface TeamStatsRow {
  teamId: string;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  playoffSeed?: number | null;
  playoffFinish?: PlayoffFinish | null;
  divisionRank?: number | null;
}

export interface HubSnapshotInput {
  team: HubTeam;
  // currentWeek is the season's stored week; the snapshot shows the week to play.
  season: HubSeason | null;
  teamsById: Map<string, HubLeagueTeam>;
  seasonGames: HubGameRow[];
  teamStats: TeamStatsRow[];
  divisionStandings: DivisionTableInput[];
  players: HubPlayer[];
  opponentPlayers: LineupPlayer[];
  salaryCap: number;
  salaryFloor: number;
  // The team's changes from the offseason that opened this season; none for a first season.
  offseasonRows?: OffseasonRow[];
  // Only the Central asks for the week it just closed.
  recapWeek?: number | undefined;
  // The team that played a completed season, when the career has moved on since.
  seasonResultTeamId?: string | undefined;
  // The five best news items, and the recapped week's importance 3 ones.
  news?: HubNewsItem[];
  recapHighlights?: HubNewsItem[];
  // The coach's job; a base season has none, so it shows the starting values.
  job?: JobStanding | undefined;
  press?: PressView | null | undefined;
  market?: MarketBlock | undefined;
  draft?: DraftBlockData | null | undefined;
  renewals?: RenewalsBlock | null | undefined;
  tradeProposals?: TradeProposalsBlock | null | undefined;
}
