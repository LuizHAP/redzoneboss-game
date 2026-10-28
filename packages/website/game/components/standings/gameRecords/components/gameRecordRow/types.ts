import type { RecordGame } from '../../types';

export interface GameRecordRowProps {
  game: RecordGame;
  onGameClick?: ((gameId: string) => void) | undefined;
}
