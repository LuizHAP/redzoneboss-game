import type { OpenInjury } from '@endzone/league/repositories/injury/types';

import type { Player, PositionGroup } from '@game/lib/roster/types';

export interface PlayerGridProps {
  groups: PositionGroup[];
  injuries: Record<string, OpenInjury>;
  onOpen: (player: Player) => void;
}
