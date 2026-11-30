import type { OpenInjury } from '@endzone/league/repositories/injury/types';

import type { Player } from '@game/lib/roster/types';

export interface PlayerHeaderProps {
  player: Player;
  injury?: OpenInjury | undefined;
}
