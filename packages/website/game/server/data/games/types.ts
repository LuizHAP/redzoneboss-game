import type { Play } from '@endzone/database/schema/games';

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
