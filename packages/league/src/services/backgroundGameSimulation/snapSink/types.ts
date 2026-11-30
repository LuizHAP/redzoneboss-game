import type { NewPlay } from '@endzone/database/schema/schema';
import type { GameInjury } from '@endzone/shared/types/injury';

import type { FinalScore } from '../../gameFinalization/types';

export interface GameRowUpdate {
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  status: 'in_progress' | 'completed';
  updatedAt: string;
}

export type SnapWrite =
  | { kind: 'play'; row: NewPlay }
  | { kind: 'game'; row: GameRowUpdate }
  | { kind: 'complete'; finalScore: FinalScore; injuries?: GameInjury[] };

export interface SnapSink {
  gameId: string;
  writes: SnapWrite[];
}
