import type { PlayerPage } from '@endzone/shared/types/playerPage';

export type PlayerPageSource = 'news' | 'direct';

export interface PlayerScreenProps {
  page: PlayerPage;
  source: PlayerPageSource;
}
