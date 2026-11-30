import type { Play } from '@endzone/database/schema/games';
import type { GuidedGameState } from '@endzone/database/schema/users';
import type { PlayoffRound } from '@endzone/shared/types/season';

import type { ScheduleStadium } from '../schedule/types';

import type { GameInitialization, TeamInfo } from '@game/lib/gamePlay/types';

export type GamePlay = Pick<
  Play,
  | 'id'
  | 'gameId'
  | 'quarter'
  | 'time'
  | 'down'
  | 'distance'
  | 'yardLine'
  | 'playType'
  | 'result'
  | 'yardsGained'
  | 'description'
  | 'teamId'
  | 'isScoring'
>;

export interface GamePage {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  stadium: ScheduleStadium;
  userTeamId: string;
  initialization: GameInitialization;
  guidedGame: GuidedGameState;
}

/** One game of a watched round, shown read-only: no team of the player's in it. */
export interface WatchGamePage extends Omit<GamePage, 'userTeamId' | 'guidedGame'> {
  userTeamId: null;
  playoffRound: PlayoffRound;
  totalWeeks: number;
  /** False on the 1 seed's bye, when the team is still alive. */
  simulateRest: boolean;
}
