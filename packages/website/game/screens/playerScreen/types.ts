import type { PlayerPage } from '@endzone/shared/types/playerPage';

import type { PlayerPageOrigin } from '@game/lib/players/types';

export interface PlayerScreenProps {
  page: PlayerPage;
  origin: PlayerPageOrigin;
}
