import type { ReactNode } from 'react';

import type { GameButtonProps } from '@/components/gameButton/types';

export interface GameButtonSlotProps {
  placement: GameButtonProps['placement'];
  /** After the game button, while the game is open. */
  secondary?: ReactNode;
  /** Instead of the game button, while the game is closed. */
  closed?: ReactNode;
}
