import type { GameButtonSlotProps } from './types';

import { GameButton } from '@/components/gameButton/gameButton';
import { readGameButtonState } from '@/components/gameButton/readGameButtonState';

export async function GameButtonSlot({ placement, closed = null }: GameButtonSlotProps) {
  const game = await readGameButtonState();
  return game === null ? closed : <GameButton hasSession={game.hasSession} placement={placement} />;
}
