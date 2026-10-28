import type { Player, PositionGroup } from '@game/lib/roster/types';

export interface PlayerGridProps {
  groups: PositionGroup[];
  onOpen: (player: Player) => void;
}
