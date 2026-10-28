import type { ReactNode } from 'react';

import type { TeamGame, TeamInfo } from '../../types';

import type { GamePlay } from '@game/server/data/games/types';

export interface GamePlaysDialogProps {
  team: TeamInfo;
  game: TeamGame;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plays: GamePlay[] | null;
  isLoading: boolean;
  trigger: ReactNode;
}
