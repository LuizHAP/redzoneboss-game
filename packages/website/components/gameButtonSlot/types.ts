import type { ReactNode } from 'react';

import type { GameButtonProps } from '@/components/gameButton/types';

export interface GameButtonSlotProps {
  placement: GameButtonProps['placement'];
  closed?: ReactNode;
}
