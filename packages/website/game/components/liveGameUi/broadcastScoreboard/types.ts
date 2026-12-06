import type {
  GameLevelsView,
  TeamLevelView,
} from '@endzone/league/services/teamAggressiveness/types';

import type { LevelNotice } from '@game/hooks/useLevelNotice/useLevelNotice';
import type { TeamInfo } from '@game/lib/gamePlay/types';

export type Side = 'home' | 'away';

export interface BroadcastScoreboardProps {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeScore: number;
  awayScore: number;
  homeTimeouts: number;
  awayTimeouts: number;
  quarter: number;
  secondsLeft: number;
  /** The team with the ball; none before the kickoff and once the game is over */
  possession: Side | null;
  down: { down: number; distance: number; firstDownMarker: number } | null;
  isFinal: boolean;
  /** Each team's level; none until the server has said */
  aggressiveness?: GameLevelsView | null;
  notice?: LevelNotice | null;
}

export interface ScoreboardTeamProps {
  team: TeamInfo;
  score: number;
  timeouts: number;
  hasBall: boolean;
  /** The away team sits on the left, the home team on the right */
  side: 'left' | 'right';
  level?: TeamLevelView | undefined;
}

export interface ScoreboardClockProps {
  quarter: number;
  secondsLeft: number;
  down: BroadcastScoreboardProps['down'];
  isFinal: boolean;
}
