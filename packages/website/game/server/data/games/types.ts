import type { Play } from '@endzone/database/schema/games';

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
}
