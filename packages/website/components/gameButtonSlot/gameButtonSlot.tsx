import type { GameButtonSlotProps } from './types';

import { GameButton } from '@/components/gameButton/gameButton';
import { readGameButtonState } from '@/components/gameButton/readGameButtonState';

export async function GameButtonSlot({
  placement,
  secondary = null,
  closed = null,
}: GameButtonSlotProps) {
  const game = await readGameButtonState();
  if (game === null) return closed;
  return (
    <>
      <GameButton hasSession={game.hasSession} placement={placement} />
      {secondary}
    </>
  );
}
