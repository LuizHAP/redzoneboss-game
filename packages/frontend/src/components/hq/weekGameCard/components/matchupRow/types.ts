import type { HubGame } from '@endzone/shared/types/hub';
import type { ReactNode } from 'react';

export interface MatchupRowProps {
  game: HubGame;
  center: ReactNode;
}
