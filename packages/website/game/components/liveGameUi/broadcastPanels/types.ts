import type {
  SimulationEvent,
  SimulationGameState,
  TeamSimulationStats,
} from '@endzone/shared/types/simulation';

import type { Drive } from '@game/lib/gamePlay/currentDrive';
import type { PlayCaption, TeamInfo } from '@game/lib/gamePlay/types';

export interface BroadcastPanelsProps {
  plays: SimulationEvent[];
  gameState: SimulationGameState | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  caption: PlayCaption | null;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
}

export interface PlayByPlayListProps {
  plays: SimulationEvent[];
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  quarter: number;
  caption: PlayCaption | null;
}

export interface DriveSummaryProps {
  team: TeamInfo | null;
  drive: Drive;
}

export interface TeamStatsSummaryProps {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeStats: TeamSimulationStats | null;
  awayStats: TeamSimulationStats | null;
}
